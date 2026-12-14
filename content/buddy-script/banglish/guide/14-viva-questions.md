---
title: "Viva te ki jiggesh korte pare"
summary: "18 ta shombhabbo proshno ar uttor er mul kotha. Flashcard e practice korte paro."
---

| Proshno | Uttor er mul kotha |
| --- | --- |
| `/api` Next.js diye proxy keno? | Cookie first-party, `SameSite=Lax` kaj kore, CORS nai, API URL server e thake |
| Duita token keno? | Chhoto JWT = protita request e DB lookup nai; lomba refresh token = DB te thake bole revoke kora jay |
| Refresh token er shudhu hash keno? | DB leak hole-o kaje lagar moto token pay na; random 48 byte token er jonno SHA-256 jothesto |
| Reuse detection shoho refresh-token rotation ki? | Protita refresh purono token revoke kore; revoke howa token abar dekha gele churi → puro family revoke |
| 10 second grace window keno? | Duita tab ekshathe refresh korle user logout howa uchit na |
| Ojana email e dummy bcrypt hash keno? | Thaka ar na thaka email e ekoi timing → user enumeration nai |
| CSRF kivabe samlano? | `SameSite=Lax` cookie + non-GET request e `Origin`/`Referer` allow-list |
| Private post e 403 na, 404 keno? | 403 dile post je ache sheta confirm hoye jay |
| Feed e `OR` er bodole `UNION ALL` keno? | Protita branch nijer index e hete N row e thame; `OR` ekta sorted index use korte pare na |
| Keyset bonam OFFSET pagination? | OFFSET row pore fele dey, notun post ashle shore jay; keyset shoja `(created_at, id) < cursor` e laph dey |
| Cursor e `id` keno? | Duita row er `created_at` ek hole tie-breaker |
| Like idempotent kivabe? | `PUT`/`DELETE`, composite PK, `skipDuplicates`; row bodlalei shudhu counter nore |
| Denormalised counter keno? | Feed kokhono `COUNT(*)` chalay na; same transaction e update kore thik rakha |
| Feed e N+1 kivabe atkao? | `IN (...ids)` diye batch query ar recent liker er jonno ekta `LATERAL` query |
| Shudhu ek level reply keno? | Shoja query ar UI; reply er reply `parentId` hishebe root pay |
| Fan-out on write bonam read? | Write: read shosta, boro author e dami; read: ulta. Follower limit diye hybrid |
| Redis bondho hole? | `withRedis` fallback dey; timeline SQL theke ashe. Dhir, kintu bhul na |
| `FOR UPDATE SKIP LOCKED` keno? | Onek worker ekshathe alada job claim korte pare, block ba duibar chalano chara |
