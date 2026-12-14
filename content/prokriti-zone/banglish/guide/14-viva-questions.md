---
title: "Viva te ki jiggesh korte pare"
summary: "16 ta shombhabbo proshno ar uttorer mul point. Flashcard e practice koro."
---

| Proshno | Uttorer mul point |
| --- | --- |
| Browser keno kokhono Supabase call kore na? | RLS on, policy nai, tai public key kichui korte pare na; shob access secret key shoho server action e; validate er jayga ekta |
| Server e abar dam hishab keno? | Hidden input ar localStorage edit kora jay; dam ar delivery charge ashe catalog ar `site.ts` theke |
| Order er jonno Postgres function keno? | Order + item + stock ek transaction e; hoy shob, noy kichui na, item chara order hoy na |
| Shesh packet er dujon kreta kivabe shamlano? | `place_order` er bhitore stock kome; shunner niche gele raise ar rollback; row update ekta ekta kore hoy |
| Stock variant JSON er bhitore keno? | Stock weight onujayi; variant shob shomoy product er sathe pora; `stock` key nai = gona hoy na |
| Checkout e `23505` mane ki? | `order_no` e unique violation; notun number banao ar abar try, 4 bar porjonto |
| `order_items` er products e FK nai keno? | Eta naam, weight ar dam er snapshot; product bodlale ba delete hole o purono order thik |
| Tracking tottho leak atkay kivabe? | Order number + phone ek query te; "order nai" ar "phone bhul" e eki message; shudhu nirapod column select |
| `"use cache"` + `cacheLife("max")` + `updateTag` ki kore? | Tag shoho chirokal cache; admin edit ba stock change e tag clear; shomoy diye revalidate nai |
| proxy.ts bonam requireAdmin? | Proxy `/admin/*` e cookie refresh ar age redirect kore; `requireAdmin` protita page ar action e ashol JWT + allowlist check kore |
| `import "server-only"` keno? | Client component import korle build error, tai secret key browser e pouchhay na |
| Admin search theke `, ( ) % *` keno fela? | `or()` PostgREST filter syntax use kore; raw input condition jurte parto (filter injection) |
| Order cancel hole stock er ki hoy? | `set_order_status` ferot jog kore; reopen e abar ber, 0 e clamp; `for update` lock dui bar gona atkay |
| Dashboard SQL e keno? | Shob order Node e ana lage na; ek JSON result; `generate_series` khali din bhore |
| `at time zone 'Asia/Dhaka'` keno? | `created_at` UTC; shop er "aj" holo Dhaka r din (UTC+6) |
| Browser e chobi choto keno? | Phone er chobi boro; 1200 px WEBP mobile data te druto upload; server tobuo type ar 5 MB check kore |
