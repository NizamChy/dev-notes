---
title: "Feeror ki, ar eta kivabe shajano"
summary: "Bangladesh er jonno ekta clothing store: storefront, admin panel ar shared commerce core, ekta monorepo te."
---

Feeror ("Forged for every day") Bangladesh er jonno banano ekta fashion e-commerce platform. Er tin ta ongsho:

- **Storefront** (`apps/web`): home, filter shoho shop, category ar product page, bag, cash on delivery (COD) checkout, customer account. Live ache `feeror.com` e.
- **Admin panel** (`apps/admin`): dashboard, status flow ar print kora jay emon invoice shoho order, size × colour variant shoho product, category, inventory, customer. Live ache `admin.feeror.com` e.
- **Shared package** (`packages/*`): database schema, auth setup, business rule, UI token.

## Stack

| Layer | Ki use hoyeche |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions, `use cache`), React 19 |
| Language | Shob jaygay TypeScript |
| Database | Neon serverless PostgreSQL |
| ORM | Drizzle ORM + drizzle-kit migration |
| Auth | Better Auth (email + password, role) |
| Validation | Zod 4 |
| Styling | Tailwind CSS v4, shared theme |
| Monorepo | npm workspaces + Turborepo |
| Test | Vitest (pure business rule) |
| Hosting | Duita Vercel project, ekta Neon database |

## Folder

```text
apps/web        storefront (port 3000)
apps/admin      admin panel (port 3001)
packages/db     Drizzle schema, migrations, DB client
packages/auth   Better Auth config (shared by both apps)
packages/core   pricing, cart, checkout, stock, order status, BD locations
packages/ui     Tailwind v4 theme, logo, money helpers, image loader
docs/adr        architecture decisions
```

## Main niyom

README te shoja bola ache: business rule (pricing, stock, order) thakbe shared package e, **kokhono ekta app er bhetore na**. Duita app e eki `placeOrder`, `computeTotals` ar `canTransition` import kore. Tai ekta order er dam koto, ba kon status move allowed, ei niye storefront ar admin kokhono alada kotha bolbe na.

## Ekhon kothay ache

Phase 0 (monorepo, schema, CI) ar Phase 1 (auth, catalog, order, COD checkout, deploy) shesh. Online payment (SSLCommerz, bKash), courier booking (Steadfast, Pathao) ar SMS Phase 2 te. Er jonno schema te `payments` ar `shipments` table agei ache.
