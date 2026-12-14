---
title: "Viva questions"
summary: "Ei project niye interviewer je proshno korte pare, chhoto uttor shoho."
---

**Q: Express na, Hono keno?**
Hono web-standard `Request`/`Response` er upor banano. Eki app local e Node e (`@hono/node-server`) ar Vercel function hisebe kono bodol chara chole. Chhoto, fast, ar `zValidator` diye shuru theke sesh porjonto typed.

**Q: Frontend API er URL na diye `/api-proxy/...` call kore keno?**
Jate HTTP-only session cookie first-party hoy (site er eki domain). Onek browser third-party cookie block kore. CORS preflight o lage na.

**Q: Kacher store kivabe khojo?**
`store.location` latitude/longitude theke generate kora PostGIS `geography` point, GiST index shoho. Query district diye filter kore ar `ST_Distance(location, point)` diye sort kore, jeta meter dey.

**Q: Browser order body te total pathay. Sheta use koro?**
Na. API oi store theke item abar load kore, available ar per-order limit check kore, ar shared `orderTotals` diye subtotal, discount, delivery charge hishab kore. Browser er number bad.

**Q: Duita order eki code pay na kivabe?**
Number ashe Postgres sequence (`nextval`) theke, jeta atomic. Order ar tar line ekta transaction e insert hoy.

**Q: Duijon patient eki shathe sesh serial book korle?**
Booking ekta transaction e chole jeta age `SELECT ... FOR UPDATE` diye chamber row lock kore. Ditiyo request wait kore, tarpor dekhe slot full, ar pay "All serials for this slot are booked".

**Q: `order_item` product er title ar dam copy kore keno?**
Eta snapshot. Pore store product er nam ba dam bodlaleo purono order e ja bikri hoyechilo tai dekhate hobe.

**Q: Ekjon store manager ke onno store edit korte deya hoy na kivabe?**
Merchant role er `user_role` row e `store_id` thake (CHECK constraint diye badhyo). `hasRole` store role tokhoni mane jokhon tar `store_id` route er store er sathe mile. `super_admin` shob paar hoy.

**Q: SMS provider chara OTP response e ferot ashe. Eta bipojjonok na?**
Eta demo behaviour, ar customer chara onno role er je kono account er jonno bondho (`hasStaffRole` FORBIDDEN throw kore). Staff er bodole phone + password.

**Q: TanStack Query na Zustand, kivabe bacho?**
Server data (store, order) TanStack Query te: caching, refetch, invalidation. Shudhu browser er state (cart, session, location, theme) Zustand e `persist` shoho.

**Q: User er cart na hariye Redux sorale kivabe?**
Zustand store ekta storage wrapper use kore je notun key khali hole purono `persist:root` Redux data theke state banay. Shob store notun key te save hole purono key muche jay. Hydration kokhono throw kore na.

**Q: Demo mode kivabe thik kore fallback korbe kina?**
Eta ekta custom axios adapter. GET e: response nai ba 5xx → demo data. Write e: shudhu 502/503 ba network error, karon 500 mane write hoye gechhe hote pare. 4xx shob shomoy user er kache jay.

**Q: Shared contract ki kaje lage?**
`packages/shared` e ek set Zod schema jeta API (validation + type), web app (runtime check) ar test (parity + contract check) use kore. Field bodlale duidikei type error dekha dey.

**Q: Database server chara test kivabe chole?**
PGlite: WebAssembly te compile kora Postgres, PostGIS shoho, Vitest er bhitore memory te chole. Production er eki Drizzle query builder.

**Q: Id gula 24-char hex string keno?**
Purono backend er MongoDB ObjectId format er sathe milate, jate ager URL ar browser e save kora cart kaj kore.

**Q: Prothome ki improve korbe?**
SMS key server e shorano, Maps key restrict kora, data migration diye ulta lat/lng thik kora, ashol payment gateway, ar shob client notun API te ele purono field name bodlano.
