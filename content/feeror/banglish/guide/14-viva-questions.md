---
title: "Viva te ki jiggesh korte pare"
summary: "16 ta shombhabbo proshno ar uttorer mul point. Flashcard e practice korte paro."
---

| Proshno | Uttorer mul point |
| --- | --- |
| Medusa keno na? | Always-on server + Redis; free tier ghumay → prothom load 30-60 s. Serverless Next.js + Neon ghumay na. ADR 0001 |
| Monorepo keno? | Duita app schema, auth ar business rule share kore; ekta change duitai te dekha jay; ekta CI |
| Package build chara `.ts` pathay keno? | `exports` source e point kore, `transpilePackages` app e compile kore; dist abar build korte hoy na |
| Integer poisha keno? | Float e gondogol (`0.1 + 0.2`); integer thik thik jog hoy; shudhu kinare convert |
| Cookie cart keno, ar tate dam nai keno? | Guest, protita add e DB write nai, chhoto; user cookie edit korte pare, tai dam shob shomoy abar pora |
| Checkout kivabe oversell atkay? | Transaction er bhetore conditional `UPDATE ... WHERE stock >= q`; 0 row → throw → rollback |
| Reserve er age line sort keno? | Protita checkout eki order e lock kore → deadlock nai |
| HTTP driver na, Neon `Pool` keno? | HTTP interactive transaction chalate pare na; checkout e ekta transaction e pora-decide-lekha lage |
| `db` Proxy keno? | Prothom use e toiri, tai `DATABASE_URL` chara import crash kore na (CI); `globalThis` e ekta pool |
| Order item snapshot keno? | Pore product edit korle purono order ar invoice kokhono bodlabe na |
| changeOrderStatus e `FOR UPDATE` ki kore? | Order row lock kore; ditiyo ekshathe change wait kore tarpor `canTransition` e fail, duibar restock hoy na |
| Cancel e stock er ki hoy? | Protita item er quantity ferot jog + reason ar actor shoho `inventory_movements` row |
| Admin kivabe protected? | Proxy dekhe session cookie ache kina; protita page o action e rank check shoho `requireRole` |
| Role e `input: false` keno? | Na hole client sign-up e `role: "admin"` pathate parto |
| Admin kivabe storefront cache refresh kore? | Bearer secret shoho `/api/revalidate` e POST; `revalidateTag("catalog")`; fail hole shudhu log |
| `timingSafeEqual` keno? | `===` prothom amil ei ferot ashe; shomoy diye secret leak hote pare |
