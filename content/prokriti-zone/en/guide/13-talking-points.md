---
title: "Interview talking points"
summary: "Points for explaining the project in an interview, not a script."
---

> Don't recite. Understand the points, say them in your own words, and open the code if you can.

## Q1. The project in one minute

- A Bangla-first organic food shop for Bangladesh: 9 categories, 50 products with weight variants, Cash on Delivery
- Next.js 16 (App Router, Cache Components, server actions), Supabase (Postgres, Auth, Storage), Tailwind v4, Netlify
- Storefront, cart, checkout, order tracking by order number + phone, and an admin panel with orders, products, categories, home page and a dashboard
- The browser never talks to the database: RLS on with no policies, everything through server actions with the secret key

## Q2. How an order is placed safely

- The cart only holds slug, weight and quantity; the checkout form sends just those
- `placeOrder` re-prices from the catalog and takes the delivery charge from a server-side zone list
- One Postgres function `place_order` inserts the order, the items and takes stock out in one transaction
- If a counted weight goes below zero, it raises `out_of_stock:<slug>:<label>` and everything rolls back; this is what handles two people buying the last packet
- Order number `PZ` + Dhaka date + 4 random digits; on a unique violation (`23505`) it retries

## Q3. Caching

- `"use cache"` + `cacheTag("products")` + `cacheLife("max")`: shop pages stay static
- Admin edits, stock-changing orders and cancellations call `updateTag`, so changes show at once, no timer
- One cached list of all products; `getProduct` and `productsIn` filter it

## Q4. Admin security

- Supabase Auth password login plus an `ADMIN_EMAILS` allowlist; a non-admin is signed out immediately
- `proxy.ts` refreshes the session on `/admin/*` only, as an optimistic layer
- `requireAdmin()` at the top of every admin page and server action, because server actions are public endpoints
- `server-only` imports keep the secret-key client out of the browser bundle

## Q5. Things done in the database on purpose

- Checks (phone regex, lengths, qty 1-50) as a last guard behind the TypeScript checks
- Stock lives inside each variant's JSONB; `adjust_stock` edits it with `jsonb_set` and keeps the order
- `set_order_status`: cancel puts stock back, reopen takes it out (clamped), `for update` lock
- `dashboard_stats`: sums, a daily series with `generate_series`, Dhaka days, previous-period comparison

## Q6. What I would do next

- Online payment (bKash / SSLCommerz) and a courier API (already on the README list)
- Rate limiting on checkout and tracking (they are public forms)
- Tests for the SQL functions and the checkout action
- Customer accounts if repeat buyers want order history
