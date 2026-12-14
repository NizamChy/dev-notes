---
title: "What the project is, and how a request flows"
summary: "A Bangla-first organic food shop with Cash on Delivery. Stack, folders, and who talks to the database."
---

Prokriti Zone (প্রকৃতি জোন) is an online shop for organic food: seeds, superfood powders, spices, leafy powders, nuts, herbal teas and traditional snacks. The whole storefront is in Bangla, payment is **Cash on Delivery (COD)**, and there is an admin panel at `/admin`.

- Live: https://prokriti-zone.netlify.app
- Stack: Next.js 16 (App Router, Cache Components, server actions), TypeScript, Tailwind CSS v4, Supabase (Postgres, Auth, Storage), Netlify
- Catalog: 9 categories, 50 products, each with weight variants (`250g`, `500g` ...) and optional sale prices

## The big idea: the browser never talks to Supabase

```text
Browser ──form submit──► Server action (placeOrder, trackOrder, saveProduct ...)
                              │  validates, re-prices, checks admin
                              ▼
                        serviceClient()  (secret key, server only)
                              │
                              ▼
                        Supabase Postgres  (RLS on, no policies)
```

- Every table has row-level security **on with no policies**. So the public (anon) key can read or write nothing.
- All reads and writes go through server code that holds `SUPABASE_SECRET_KEY`.
- No REST API was written by hand. Forms call **server actions** directly (`useActionState`).

Why this way? A small shop has no need for customers to hit the database. Keeping everything on the server means one place to validate, and no RLS policy to get wrong.

## Folders

```text
src/app/(shop)/        storefront: home, shop, category, product, cart, checkout, track-order, policy
src/app/admin/         login, (panel)/ orders, products, categories, home page, dashboard
src/app/admin/*.ts     admin server actions (actions.ts, product-actions.ts, content-actions.ts)
src/components/        cart provider, cart drawer, product card, hero slider, deal section ...
src/lib/catalog.ts     types, price/stock helpers, seed catalog
src/lib/products.ts    cached loaders ("use cache")
src/lib/orders.ts      order status labels, phone normalising
src/lib/supabase/      serviceClient (secret key) and sessionClient (cookies)
src/proxy.ts           refreshes the admin session on /admin routes
supabase/migrations/   tables, RPC functions, storage bucket, seed
```

`(shop)` is a **route group**: the brackets keep it out of the URL, but all shop pages share one layout (header, cart drawer, footer). The admin gets its own layout without them.

## Works without a database

```ts
// src/lib/products.ts
if (!process.env.SUPABASE_SECRET_KEY) return seedProducts;
```

With no Supabase keys the shop still runs from the seed catalog in `catalog.ts`; orders just aren't saved. Handy for a first clone and for demos.
