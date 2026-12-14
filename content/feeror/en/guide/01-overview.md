---
title: "What Feeror is, and how it is laid out"
summary: "A clothing store for Bangladesh: storefront, admin panel and a shared commerce core in one monorepo."
---

Feeror ("Forged for every day") is a fashion e-commerce platform built for Bangladesh. It has three parts:

- **Storefront** (`apps/web`): home, shop with filters, category and product pages, bag, cash-on-delivery (COD) checkout, customer accounts. Live at `feeror.com`.
- **Admin panel** (`apps/admin`): dashboard, orders with a status flow and printable invoice, products with size × colour variants, categories, inventory, customers. Live at `admin.feeror.com`.
- **Shared packages** (`packages/*`): database schema, auth setup, business rules, UI tokens.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions, `use cache`), React 19 |
| Language | TypeScript everywhere |
| Database | Neon serverless PostgreSQL |
| ORM | Drizzle ORM + drizzle-kit migrations |
| Auth | Better Auth (email + password, roles) |
| Validation | Zod 4 |
| Styling | Tailwind CSS v4 with a shared theme |
| Monorepo | npm workspaces + Turborepo |
| Tests | Vitest (pure business rules) |
| Hosting | Two Vercel projects, one Neon database |

## Folders

```text
apps/web        storefront (port 3000)
apps/admin      admin panel (port 3001)
packages/db     Drizzle schema, migrations, DB client
packages/auth   Better Auth config (shared by both apps)
packages/core   pricing, cart, checkout, stock, order status, BD locations
packages/ui     Tailwind v4 theme, logo, money helpers, image loader
docs/adr        architecture decisions
```

## The main rule

The README states it directly: business rules (pricing, stock, orders) live in shared packages, **never inside a single app**. Both apps import the same `placeOrder`, `computeTotals` and `canTransition`. That way the storefront and the admin can never disagree on what an order costs or which status move is allowed.

## Status

Phase 0 (monorepo, schema, CI) and Phase 1 (auth, catalog, orders, COD checkout, deploy) are done. Online payments (SSLCommerz, bKash), courier booking (Steadfast, Pathao) and SMS are Phase 2. The schema already has `payments` and `shipments` tables for that.
