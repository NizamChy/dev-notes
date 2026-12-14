---
title: "Medusa na niye nijer Next.js stack keno"
summary: "ADR 0001: free tier hosting, cold start, ar nije commerce bananor dam."
---

Repo te decision gulo `docs/adr/` e rakha. Prothom ADR ta shobcheye boro choice ta bekkha kore.

## Shomossha

Feeror er dorkar chilo storefront, admin, ar Bangladesh er moto commerce (COD, bKash, SSLCommerz, local courier), shob **free tier hosting** e.

Prothome Medusa v2 bhaba hoyechilo. Eta shoktishali headless commerce engine, admin o ready. Kintu:

- Eta **shob shomoy chalu thaka Node server** hishebe chole, ar Redis chay.
- Free tier e (Render, Koyeb, Railway trial) emon server **idle thakle ghumiye pore**.
- Ghum er por prothom visitor ke **30 theke 60 second** wait korte hoy. Shop er jonno oi visitor chole jabe.

## Decision

```text
apps/web + apps/admin   Next.js 16 on Vercel (serverless, no sleep)
packages/db             Drizzle ORM over Neon serverless PostgreSQL
shared packages         pricing, stock, orders
```

Serverless function millisecond e start hoy, Neon database o druto jage, tai user bujhte pare emon "ghum" nai.

## Trade-off (ADR e lekha)

- Launch e mashe ৳0 hosting, druto ar cached storefront.
- Bangladesh er checkout, payment ar courier flow puropuri nijer haate.
- **Dam:** cart, stock reservation ar order state machine haate banate hoy, tai solid unit test lage. Eijonno `packages/core` e Vitest suite ache.
- **Dam:** admin UI shuru theke banano. Medusa Admin er cheye beshi kaj, kintu brand mile ar dorkar moto.

## Interview e kivabe bolbo

"Mojar jonno custom nei nai. Hosting budget chilo shunno, ar free tier e always-on server mane prothom load e 30 second. Serverless Next.js ar serverless Postgres oita dur korche. Dam hishebe commerce core nije likhte hoyeche, tai ota chhoto rekhechi, jotota para pure, ar test kora."
