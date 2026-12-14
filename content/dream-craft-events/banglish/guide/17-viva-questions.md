---
title: "Viva te ki jiggesh korte pare"
summary: "16 ta shombhabbo proshno ar uttor er mul kotha. Flashcard e practice korte paro."
---

| Proshno | Uttor er mul kotha |
| --- | --- |
| Browser shorashori Express e call kore na keno? | Next.js rewrite → same origin → first-party cookie, CORS preflight nai, proxy.ts cookie porte pare |
| Duita token keno? | Access chhoto meyad (batil kora jay na bole); refresh lomba, DB te, revoke kora jay |
| Token localStorage e na rekhe cookie te keno? | httpOnly → JS porte pare na → XSS e churi hoy na |
| Refresh token DB te plain na keno? | DB leak holeo login kora jay na; random 48 byte, tai bcrypt na HMAC e jothesto |
| Batil refresh token abar ashle? | Churi dhora porlo → user er shob refresh token revoke |
| JWT valid, tobu DB theke role keno? | Role change/deactivate shathe shathe kaje lagbe, 15 min opekkha na |
| Onner booking id dile 403 na 404 keno? | 403 bole dey booking ache; 404 kichui bole na |
| Seat booking e na, payment e komay keno? | Unpaid booking seat atkiye "sold out" banabe na |
| Oversell kivabe atkano? | `updateMany where seatsSold <= total - qty` + `count === 0` → 409, transaction rollback |
| Duibar pay korle? | Booking update `where status in [PENDING, FAILED]` → dwitiyo ta count 0 → 409 |
| Order e price client theke na keno? | DevTools e bodlano jay; server DB theke price ney |
| Order status bhul dike gele? | `transitions` map; allowed na hole 400 |
| `req.query` e na rekhe `res.locals` keno? | Express 5 e `req.query` read-only getter |
| Image disk e na DB te keno? | Vercel filesystem ephemeral; sharp diye chhoto WebP |
| Dashboard e 5 ta query eksathe 401 pele? | Ekta refresh promise share hoy; noyto rotation reuse detection logout kore dito |
| Migration e unpooled URL keno? | PgBouncer transaction mode e advisory lock/lomba transaction thik chole na |
