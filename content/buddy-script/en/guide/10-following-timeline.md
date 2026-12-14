---
title: "Following timeline: Redis fan-out on write, celebrities on read"
summary: "A sorted set per user, filled by a background job; big authors merged at read time; SQL fallback when Redis is down."
---

The "Following" tab shows public posts of people you follow plus your own. Two classic designs:

| | Fan-out on **write** | Fan-out on **read** |
| --- | --- | --- |
| When posting | Push the post id into every follower's timeline | Nothing |
| When reading | Read one list | Query every followee's posts and merge |
| Weak spot | An author with millions of followers = millions of writes | Slow reads if you follow many people |

Buddy Script uses a **hybrid**.

## The write path

On create, a `timeline.fanout` job is enqueued in the same transaction as the post. The job pushes the id into each follower's Redis sorted set `tl:<followerId>` (score = `created_at` in ms):

```ts
// apps/api/src/modules/timeline/timeline.service.ts (fanoutPost)
if (post.visibility !== "PUBLIC" || post.author.followerCount > env.FANOUT_FOLLOWER_LIMIT) return;

// Walk followers in primary-key order, 1000 at a time, one pipelined round trip per batch.
```

- Private posts only go to the author's own timeline.
- Authors above `FANOUT_FOLLOWER_LIMIT` (default 10 000) are **not** fanned out: a post costs O(1) writes however big the audience.
- Followers are read in batches of 1000 with keyset paging on `followerId`, and each batch is one Redis pipeline.

The add is a small Lua script, so check-and-write is atomic:

```lua
-- apps/api/src/modules/timeline/timeline.service.ts (ADD_IF_BUILT)
if redis.call('EXISTS', KEYS[1]) == 1 then
  redis.call('ZADD', KEYS[1], ARGV[1], ARGV[2])
  redis.call('ZREMRANGEBYRANK', KEYS[1], 0, -(tonumber(ARGV[3]) + 2))
  return 1
end
return 0
```

It only writes to timelines that **already exist** (a user who never opened the tab costs nothing), and trims to `TIMELINE_MAX = 800` entries. Keys expire after 7 idle days.

## The read path

```ts
// apps/api/src/modules/timeline/timeline.service.ts
export async function followingTimeline(viewerId: string, take: number, cursor?: Cursor) {
  const cached = getRedis() ? await cachedPage(viewerId, take, cursor) : null;
  if (!cached) return sqlTimeline(viewerId, take, cursor);
  // Fan-out on read for celebrities, merged with the fanned-out timeline.
  const celebs = await sqlTimeline(viewerId, take, cursor, true);
  if (celebs.length === 0) return cached;
  ...
```

- Missing timeline: rebuilt lazily from Postgres, with a `_built` marker member at `+inf` so "built but empty" differs from "missing".
- A page is one `ZREVRANGEBYSCORE` from the cursor's timestamp.
- Celebrity posts come from SQL and are merged, sorted and de-duplicated.
- Paging past the 800 cached entries falls back to SQL.

## Redis is only a cache

```ts
// apps/api/src/lib/redis.ts
// Fail fast instead of queueing commands while disconnected; callers fall back to SQL.
enableOfflineQueue: false,
```

`withRedis(fallback, fn)` returns the fallback if Redis isn't configured, isn't ready within 1.5 s, or throws. Then the timeline is served by `sqlTimeline` (a `LATERAL` index scan per followee). A Redis outage costs speed, never correctness. `/api/health` reports `redis: "ok" | "down" | "off"`.

## Keeping it fresh

- Follow/unfollow: `invalidateTimeline(viewerId)` deletes the key; it is rebuilt on next read.
- Deleted or made-private posts: every candidate id is re-checked with `visibleTo` while hydrating, so stale entries just drop out. The cursor follows the candidates, not the survivors, so paging always moves forward.
- Private → public edit: a new fan-out job is enqueued.
