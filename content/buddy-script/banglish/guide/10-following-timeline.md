---
title: "Following timeline: Redis e fan-out on write, celebrity on read"
summary: "User proti ekta sorted set, background job bhore; boro author read er shomoy merge; Redis bondho hole SQL fallback."
---

"Following" tab dekhay tumi jader follow koro tader public post ar tomar nijer post. Duita classic design:

| | Fan-out on **write** | Fan-out on **read** |
| --- | --- | --- |
| Post korar shomoy | Protita follower er timeline e post id dhokao | Kichu na |
| Porar shomoy | Ekta list poro | Protita followee er post query kore merge |
| Durbolota | Dosh lakh follower er author = dosh lakh write | Onek manush follow korle read dhir |

Buddy Script **hybrid** use kore.

## Write path

Create er shomoy post er same transaction e ekta `timeline.fanout` job enqueue hoy. Job ta id ke protita follower er Redis sorted set `tl:<followerId>` e dhokay (score = ms e `created_at`):

```ts
// apps/api/src/modules/timeline/timeline.service.ts (fanoutPost)
if (post.visibility !== "PUBLIC" || post.author.followerCount > env.FANOUT_FOLLOWER_LIMIT) return;

// Walk followers in primary-key order, 1000 at a time, one pipelined round trip per batch.
```

- Private post shudhu author er nijer timeline e jay.
- `FANOUT_FOLLOWER_LIMIT` (default 10 000) er beshi follower er author ke fan-out **kora hoy na**: audience joto boroi hok, post e O(1) write.
- Follower `followerId` er upor keyset paging diye 1000 kore pora hoy, ar protita batch ekta Redis pipeline.

Add ta ekta chhoto Lua script, tai check ar write atomic:

```lua
-- apps/api/src/modules/timeline/timeline.service.ts (ADD_IF_BUILT)
if redis.call('EXISTS', KEYS[1]) == 1 then
  redis.call('ZADD', KEYS[1], ARGV[1], ARGV[2])
  redis.call('ZREMRANGEBYRANK', KEYS[1], 0, -(tonumber(ARGV[3]) + 2))
  return 1
end
return 0
```

Eta shudhu **agei ache** emon timeline e lekhe (je user kokhono tab khole ni, tar khoroch shunno), ar `TIMELINE_MAX = 800` entry te kete dey. 7 din idle thakle key expire.

## Read path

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

- Timeline na thakle: Postgres theke lazily rebuild, `+inf` e ekta `_built` marker member shoho, jate "banano kintu khali" ar "nai" alada bojha jay.
- Ekta page cursor er timestamp theke ekta `ZREVRANGEBYSCORE`.
- Celebrity post SQL theke ashe, merge, sort ar de-duplicate hoy.
- 800 cached entry er pore gele SQL e fallback.

## Redis shudhu cache

```ts
// apps/api/src/lib/redis.ts
// Fail fast instead of queueing commands while disconnected; callers fall back to SQL.
enableOfflineQueue: false,
```

Redis configure na thakle, 1.5 sec e ready na hole ba error dile `withRedis(fallback, fn)` fallback ferot dey. Tokhon timeline `sqlTimeline` theke ashe (protita followee er jonno `LATERAL` index scan). Redis bondho hole gothi kome, bhul kokhono hoy na. `/api/health` `redis: "ok" | "down" | "off"` report kore.

## Taja rakha

- Follow/unfollow: `invalidateTimeline(viewerId)` key muche dey; porer read e abar bane.
- Delete ba private kora post: hydrate korar shomoy protita candidate id abar `visibleTo` diye check hoy, tai purono entry nijei pore jay. Cursor survivor na, candidate ke follow kore, tai paging shob shomoy shamne aguy.
- Private → public edit: notun fan-out job enqueue hoy.
