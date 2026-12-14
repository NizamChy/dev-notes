---
title: "Why a custom Next.js stack instead of Medusa"
summary: "ADR 0001: free-tier hosting, cold starts, and what you pay for building commerce yourself."
---

The repo keeps its decisions in `docs/adr/`. The first one explains the biggest choice.

## The problem

Feeror needed a storefront, an admin, and Bangladesh-specific commerce (COD, bKash, SSLCommerz, local couriers), on **free-tier hosting**.

Medusa v2 was considered first. It is a strong headless commerce engine with a ready-made admin. But:

- It runs as an **always-on Node server** and expects Redis.
- On free tiers (Render, Koyeb, Railway trial) such servers **sleep when idle**.
- The first visitor after a sleep waits **30 to 60 seconds**. For a shop, that visitor is gone.

## The decision

```text
apps/web + apps/admin   Next.js 16 on Vercel (serverless, no sleep)
packages/db             Drizzle ORM over Neon serverless PostgreSQL
shared packages         pricing, stock, orders
```

Serverless functions start in milliseconds and Neon's database wakes quickly, so nothing "sleeps" in a way users notice.

## The trade-offs (written in the ADR)

- ৳0 per month hosting at launch, fast and cached storefront.
- Full control over Bangladesh checkout, payment and courier flows.
- **Cost:** cart, stock reservation and the order state machine are built by hand, so they need solid unit tests. That is why `packages/core` has a Vitest suite.
- **Cost:** the admin UI is built from scratch. More work than Medusa Admin, but branded and tailored.

## How to say it in an interview

"I didn't pick custom because it's fun. The hosting budget was zero, and an always-on server on a free tier means a 30-second first load. Serverless Next.js plus serverless Postgres removed that. The price was writing the commerce core myself, so I kept it small, pure where possible, and tested."
