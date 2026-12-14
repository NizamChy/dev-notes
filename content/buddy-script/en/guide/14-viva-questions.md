---
title: "What a viva might ask"
summary: "18 likely questions and the key points of the answers. You can practice them in the flashcards."
---

| Question | Key points of the answer |
| --- | --- |
| Why proxy `/api` through Next.js? | Cookies become first-party, `SameSite=Lax` works, no CORS, the API URL stays server-side |
| Why two tokens? | Short JWT = no DB lookup per request; long refresh token = can be revoked because it lives in the DB |
| Why store only a hash of the refresh token? | A DB leak doesn't give usable tokens; SHA-256 is enough for random 48-byte tokens |
| What is refresh-token rotation with reuse detection? | Each refresh revokes the old token; a revoked token seen again means theft → revoke the whole family |
| Why the 10-second grace window? | Two tabs refreshing at once shouldn't log the user out |
| Why a dummy bcrypt hash for unknown emails? | Same timing for existing and missing emails → no user enumeration |
| How is CSRF handled? | `SameSite=Lax` cookies + `Origin`/`Referer` allow-list on non-GET requests |
| Why 404 and not 403 for a private post? | 403 would confirm the post exists |
| Why `UNION ALL` instead of `OR` in the feed? | Each branch walks its own index and stops after N rows; `OR` can't use one ordered index |
| Keyset vs OFFSET pagination? | OFFSET scans and throws away rows, and shifts when new posts arrive; keyset jumps to `(created_at, id) < cursor` |
| Why is `id` in the cursor? | Tie-breaker when two rows share `created_at` |
| How are likes idempotent? | `PUT`/`DELETE`, composite PK, `skipDuplicates`; the counter moves only when a row changed |
| Why denormalised counters? | The feed never runs `COUNT(*)`; kept right by updating in the same transaction |
| How do you avoid N+1 in the feed? | Batch queries with `IN (...ids)` and one `LATERAL` query for recent likers |
| Why only one level of replies? | Simple queries and UI; a reply to a reply gets the root as `parentId` |
| Fan-out on write vs read? | Write: cheap reads, expensive for big authors; read: the opposite. Hybrid with a follower limit |
| What if Redis is down? | `withRedis` returns a fallback; the timeline is served from SQL. Slower, never wrong |
| Why `FOR UPDATE SKIP LOCKED`? | Many workers can claim different jobs at once without blocking or double-running |
