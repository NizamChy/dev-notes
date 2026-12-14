---
title: "Feeror কী, আর এটা কীভাবে সাজানো"
summary: "বাংলাদেশের জন্য একটা clothing store: storefront, admin panel আর shared commerce core, একটা monorepo-তে।"
---

Feeror ("Forged for every day") বাংলাদেশের জন্য বানানো একটা fashion e-commerce platform। এর তিনটা অংশ:

- **Storefront** (`apps/web`): home, filter সহ shop, category আর product page, bag, cash on delivery (COD) checkout, customer account। Live আছে `feeror.com`-এ।
- **Admin panel** (`apps/admin`): dashboard, status flow আর print করা যায় এমন invoice সহ order, size × colour variant সহ product, category, inventory, customer। Live আছে `admin.feeror.com`-এ।
- **Shared package** (`packages/*`): database schema, auth setup, business rule, UI token।

## Stack

| Layer | কী ব্যবহার হয়েছে |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions, `use cache`), React 19 |
| Language | সব জায়গায় TypeScript |
| Database | Neon serverless PostgreSQL |
| ORM | Drizzle ORM + drizzle-kit migration |
| Auth | Better Auth (email + password, role) |
| Validation | Zod 4 |
| Styling | Tailwind CSS v4, shared theme |
| Monorepo | npm workspaces + Turborepo |
| Test | Vitest (pure business rule) |
| Hosting | দুইটা Vercel project, একটা Neon database |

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

## মূল নিয়ম

README-তে সোজা বলা আছে: business rule (pricing, stock, order) থাকবে shared package-এ, **কখনো একটা app-এর ভেতরে না**। দুইটা app একই `placeOrder`, `computeTotals` আর `canTransition` import করে। তাই একটা order-এর দাম কত, বা কোন status move allowed, এ নিয়ে storefront আর admin কখনো আলাদা কথা বলবে না।

## এখন কোথায় আছে

Phase 0 (monorepo, schema, CI) আর Phase 1 (auth, catalog, order, COD checkout, deploy) শেষ। Online payment (SSLCommerz, bKash), courier booking (Steadfast, Pathao) আর SMS Phase 2-তে। এর জন্য schema-তে `payments` আর `shipments` table আগেই আছে।
