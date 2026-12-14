---
title: "Interview talking points"
summary: "Panch ta uttore Feeror bojhanor point, mukhosto korar script na."
---

> Mukhosto bolo na. Protita point bujho, nijer moto kore bolo, ar parle code khule dekhao.

## Q1. Ek minute e project

- Bangladesh er jonno clothing e-commerce: storefront feeror.com e, admin admin.feeror.com e
- Turborepo monorepo: duita Next.js 16 app + shared `db`, `auth`, `core`, `ui` package
- Neon Postgres + Drizzle, role shoho Better Auth, 64 district shoho COD checkout
- Business rule shudhu `packages/core` e, tai dam ar status niye duita app eki kotha bole

## Q2. Medusa keno na / ei stack keno

- Hosting budget ৳0; Medusa always-on server + Redis chay
- Free tier server ghumay → prothom load 30 theke 60 second
- Vercel e serverless Next.js + serverless Postgres: ghum nai
- Dam: cart, stock ar state machine nije likhechi → pure rekhechi ar unit test korechi

## Q3. Checkout kivabe kokhono oversell kore na

- Ekta `db.transaction`; dam DB theke abar pora, kokhono cookie theke na
- `UPDATE ... SET stock = stock - q WHERE id = ? AND stock >= q RETURNING id`
- 0 row → stock kom → throw → shob rollback
- Line variant id diye sort, tai ekshathe chola checkout eki order e lock kore (deadlock nai)
- Order number `FR-YYMMDD-NNNN` Dhaka time e, `onConflictDoNothing` diye retry
- Neon WebSocket `Pool`, karon HTTP driver interactive transaction parena

## Q4. Data model er decision

- Taka integer poisha te: float er gondogol nai; `formatPrice` non-integer refuse kore
- Variant = protita size × colour er ekta row, option `jsonb` e, nijer dam ar stock
- Order item snapshot (title, label, SKU, dam, image): purono invoice kokhono bodlay na
- `inventory_movements` audit log + actor id shoho `order_events` timeline
- UUIDv7 key: shomoy onujayi sort hoy

## Q5. Security ar role

- `role` field e `input: false`: sign-up eta set korte pare na
- Proxy shudhu dekhe cookie ache kina (druto); protita page o action e `requireRole` ashol check kore
- Server action public endpoint → protita action er bhetore role check
- Production e `/setup` e `SETUP_TOKEN` lage; admin thakle refuse
- Guest order page: shudhu je browser order diyeche (httpOnly cookie) ba malik
- Revalidate endpoint: bearer secret `timingSafeEqual` diye mela

## Jodi jiggesh kore "ki improve korbe?"

- Online payment (SSLCommerz, bKash) ar courier booking Phase 2 e; table ready
- Ashol Postgres e `placeOrder` er integration test (ekshathe onek checkout)
- Ashol launch er age demo account muche fela
- Order number `Math.random` use kore; retry thakay thik ache, tobe DB sequence aro porishkar hoto
