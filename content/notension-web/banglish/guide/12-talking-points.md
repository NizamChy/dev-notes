---
title: "Talking points: interview e NoTension kivabe bolbo"
summary: "30 second er pitch, je decision gula defend kora jay, trade-off, ar porer kaj."
---

## 30 second er pitch

> "NoTension Bangladesh er jonno ekta multi-service marketplace: grocery, medicine, food, fashion, doctor booking ar local service, shob ekta Next.js 16 site e. Eta ekta Turborepo monorepo, Hono API, Drizzle ar Postgres/PostGIS er upor. Duita app ekta Zod contract package dhore build hoy, tai UI ja asha kore API tar theke shore jete pare na. Dam shob shomoy server e hishab hoy, auth holo Better Auth diye phone OTP ar staff er jonno role-based access, ar axios adapter e banano demo mode API bondho thakleo site chalu rakhe."

## Je decision gula bujhiye bolar moto

1. **Eki contract er pichone backend notun kore banano.** Notun API purono path e purono shape e uttor dey, module dhore. Puro shomoy UI cholche; parity test eta proman kore.
2. **Ek Zod contract, tin kaj.** API te request validation, handler e typed response, browser e runtime check (dev e strict, prod e warn).
3. **Server-side pricing.** Client er total bad. Eki `orderTotals` duidikei chole, tai ja dekho tai save hoy.
4. **`module` enum shoho ekta `store` table**, ar GiST index shoho PostGIS generated `location` column. Nearest-store meter e ekta SQL query.
5. **Concurrency database e shamlano.** Sequence theke order code, order + line ekta transaction e, doctor serial `SELECT ... FOR UPDATE` er niche.
6. **Web domain diye proxy**, jate session cookie first-party.
7. **Onek stor e security.** HTTP-only session cookie, CHECK constraint shoho store-scoped role, staff er jonno echo kora OTP nai, protected super admin.
8. **Safe write shoho demo mode.** Read je kono server error e fallback; write shudhu jokhon request nishchit pouchayni.
9. **Dhape dhape migration.** Redux → Zustand ar JS → TypeScript onek chhoto PR e, browser er save kora data muche na fele migrate kore.

## Je trade-off shikar korbo

- Purono field name (`paymet_method`, `min_purchage_amount`) rakha dekhte kharap, kintu er karone shorar shomoy UI bodlate hoyni. Egulo porishkar kora alada dhap.
- Warn mode e production e web app unvalidated data ferot dey: strictness er cheye availability beche neya.
- Demo order ar booking memory te thake, reload e hariye jay.
- README te jana gap: session store e latitude/longitude duibar rakha ar ekta hook e ulta pathano (thik korte data migration lagbe), ekta `NEXT_PUBLIC_` SMS key jeta server e shorano dorkar, ar ekhono online payment nai (payment method shudhu record hoy).

## Porer kaj

README roadmap theke: payment gateway (SSLCommerz / bKash / Nagad), background job diye order status notification, object storage e file upload, customer nije order cancel, ar ashol All Care booking.

## Je number bola jay

- 6 ta customer module + 12 role er admin panel.
- API, web ar shared package shob TypeScript; CI protita PR e lint, typecheck, unit test, build ar Playwright chalay.
- ~570 commit, beshirbhag pull request diye.
