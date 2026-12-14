---
title: "Interview talking points"
summary: "পাঁচটা উত্তরে Feeror বোঝানোর point, মুখস্থ করার script না।"
---

> মুখস্থ বোলো না। প্রতিটা point বোঝো, নিজের মতো করে বলো, আর পারলে code খুলে দেখাও।

## Q1. এক মিনিটে project

- বাংলাদেশের জন্য clothing e-commerce: storefront feeror.com-এ, admin admin.feeror.com-এ
- Turborepo monorepo: দুইটা Next.js 16 app + shared `db`, `auth`, `core`, `ui` package
- Neon Postgres + Drizzle, role সহ Better Auth, 64 district সহ COD checkout
- Business rule শুধু `packages/core`-এ, তাই দাম আর status নিয়ে দুইটা app একই কথা বলে

## Q2. Medusa কেন না / এই stack কেন

- Hosting budget ৳0; Medusa always-on server + Redis চায়
- Free tier server ঘুমায় → প্রথম load 30 থেকে 60 second
- Vercel-এ serverless Next.js + serverless Postgres: ঘুম নেই
- দাম: cart, stock আর state machine নিজে লিখেছি → pure রেখেছি আর unit test করেছি

## Q3. Checkout কীভাবে কখনো oversell করে না

- একটা `db.transaction`; দাম DB থেকে আবার পড়া, কখনো cookie থেকে না
- `UPDATE ... SET stock = stock - q WHERE id = ? AND stock >= q RETURNING id`
- 0 row → stock কম → throw → সব rollback
- Line variant id দিয়ে sort, তাই একসাথে চলা checkout একই order-এ lock করে (deadlock নেই)
- Order number `FR-YYMMDD-NNNN` Dhaka time-এ, `onConflictDoNothing` দিয়ে retry
- Neon WebSocket `Pool`, কারণ HTTP driver interactive transaction পারে না

## Q4. Data model-এর decision

- টাকা integer poisha-তে: float-এর গোলমাল নেই; `formatPrice` non-integer refuse করে
- Variant = প্রতিটা size × colour-এর একটা row, option `jsonb`-এ, নিজের দাম আর stock
- Order item snapshot (title, label, SKU, দাম, image): পুরনো invoice কখনো বদলায় না
- `inventory_movements` audit log + actor id সহ `order_events` timeline
- UUIDv7 key: সময় অনুযায়ী sort হয়

## Q5. Security আর role

- `role` field-এ `input: false`: sign-up এটা set করতে পারে না
- Proxy শুধু দেখে cookie আছে কিনা (দ্রুত); প্রতিটা page ও action-এ `requireRole` আসল check করে
- Server action public endpoint → প্রতিটা action-এর ভেতরে role check
- Production-এ `/setup`-এ `SETUP_TOKEN` লাগে; admin থাকলে refuse
- Guest order page: শুধু যে browser order দিয়েছে (httpOnly cookie) বা মালিক
- Revalidate endpoint: bearer secret `timingSafeEqual` দিয়ে মেলানো

## যদি জিজ্ঞেস করে "কী improve করবে?"

- Online payment (SSLCommerz, bKash) আর courier booking Phase 2-তে; table ready
- আসল Postgres-এ `placeOrder`-এর integration test (একসাথে অনেক checkout)
- আসল launch-এর আগে demo account মুছে ফেলা
- Order number `Math.random` ব্যবহার করে; retry থাকায় ঠিক আছে, তবে DB sequence আরো পরিষ্কার হতো
