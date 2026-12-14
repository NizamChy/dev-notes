---
title: "Following timeline: Redis এ fan-out on write, celebrity on read"
summary: "User প্রতি একটা sorted set, background job ভরে; বড় author read এর সময় merge; Redis বন্ধ হলে SQL fallback।"
---

"Following" tab দেখায় তুমি যাদের follow করো তাদের public post আর তোমার নিজের post। দুইটা classic design:

| | Fan-out on **write** | Fan-out on **read** |
| --- | --- | --- |
| Post করার সময় | প্রতিটা follower এর timeline এ post id ঢোকাও | কিছু না |
| পড়ার সময় | একটা list পড়ো | প্রতিটা followee এর post query করে merge |
| দুর্বলতা | দশ লাখ follower এর author = দশ লাখ write | অনেক মানুষ follow করলে read ধীর |

Buddy Script **hybrid** ব্যবহার করে।

## Write path

Create এর সময় post এর same transaction এ একটা `timeline.fanout` job enqueue হয়। Job টা id কে প্রতিটা follower এর Redis sorted set `tl:<followerId>` এ ঢোকায় (score = ms এ `created_at`):

```ts
// apps/api/src/modules/timeline/timeline.service.ts (fanoutPost)
if (post.visibility !== "PUBLIC" || post.author.followerCount > env.FANOUT_FOLLOWER_LIMIT) return;

// Walk followers in primary-key order, 1000 at a time, one pipelined round trip per batch.
```

- Private post শুধু author এর নিজের timeline এ যায়।
- `FANOUT_FOLLOWER_LIMIT` (default 10 000) এর বেশি follower এর author কে fan-out **করা হয় না**: audience যত বড়ই হোক, post এ O(1) write।
- Follower `followerId` এর উপর keyset paging দিয়ে 1000 করে পড়া হয়, আর প্রতিটা batch একটা Redis pipeline।

Add টা একটা ছোট Lua script, তাই check আর write atomic:

```lua
-- apps/api/src/modules/timeline/timeline.service.ts (ADD_IF_BUILT)
if redis.call('EXISTS', KEYS[1]) == 1 then
  redis.call('ZADD', KEYS[1], ARGV[1], ARGV[2])
  redis.call('ZREMRANGEBYRANK', KEYS[1], 0, -(tonumber(ARGV[3]) + 2))
  return 1
end
return 0
```

এটা শুধু **আগেই আছে** এমন timeline এ লেখে (যে user কখনো tab খোলেনি, তার খরচ শূন্য), আর `TIMELINE_MAX = 800` entry তে কেটে দেয়। 7 দিন idle থাকলে key expire।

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

- Timeline না থাকলে: Postgres থেকে lazily rebuild, `+inf` এ একটা `_built` marker member সহ, যাতে "বানানো কিন্তু খালি" আর "নেই" আলাদা বোঝা যায়।
- একটা page cursor এর timestamp থেকে একটা `ZREVRANGEBYSCORE`।
- Celebrity post SQL থেকে আসে, merge, sort আর de-duplicate হয়।
- 800 cached entry এর পরে গেলে SQL এ fallback।

## Redis শুধু cache

```ts
// apps/api/src/lib/redis.ts
// Fail fast instead of queueing commands while disconnected; callers fall back to SQL.
enableOfflineQueue: false,
```

Redis configure না থাকলে, 1.5 sec এ ready না হলে বা error দিলে `withRedis(fallback, fn)` fallback ফেরত দেয়। তখন timeline `sqlTimeline` থেকে আসে (প্রতিটা followee এর জন্য `LATERAL` index scan)। Redis বন্ধ হলে গতি কমে, ভুল কখনো হয় না। `/api/health` `redis: "ok" | "down" | "off"` report করে।

## তাজা রাখা

- Follow/unfollow: `invalidateTimeline(viewerId)` key মুছে দেয়; পরের read এ আবার তৈরি হয়।
- Delete বা private করা post: hydrate করার সময় প্রতিটা candidate id আবার `visibleTo` দিয়ে check হয়, তাই পুরনো entry নিজেই পড়ে যায়। Cursor survivor না, candidate কে follow করে, তাই paging সব সময় সামনে এগোয়।
- Private → public edit: নতুন fan-out job enqueue হয়।
