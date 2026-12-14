---
title: "Interview talking points"
summary: "Points for explaining Feeror in five answers, not a script."
---

> Don't recite. Understand each point, say it your own way, and open the code if you can.

## Q1. The project in one minute

- Clothing e-commerce for Bangladesh: storefront at feeror.com, admin at admin.feeror.com
- Turborepo monorepo: two Next.js 16 apps + shared `db`, `auth`, `core`, `ui` packages
- Neon Postgres + Drizzle, Better Auth with roles, COD checkout with all 64 districts
- Business rules live only in `packages/core`, so both apps agree on prices and statuses

## Q2. Why not Medusa / why this stack

- Budget was ৳0 hosting; Medusa needs an always-on server + Redis
- Free-tier servers sleep → 30 to 60 second first load
- Serverless Next.js on Vercel + serverless Postgres: no sleep
- Cost: wrote cart, stock and state machine myself → kept them pure and unit-tested

## Q3. How checkout never oversells

- One `db.transaction`; prices re-read from the DB, never from the cookie
- `UPDATE ... SET stock = stock - q WHERE id = ? AND stock >= q RETURNING id`
- 0 rows → not enough stock → throw → everything rolls back
- Lines sorted by variant id so concurrent checkouts lock in the same order (no deadlock)
- Order number `FR-YYMMDD-NNNN` in Dhaka time, retried with `onConflictDoNothing`
- Neon WebSocket `Pool` because the HTTP driver can't do interactive transactions

## Q4. Data modelling decisions

- Money as integer poisha: no float drift; `formatPrice` refuses non-integers
- Variant = one row per size × colour, options in `jsonb`, own price and stock
- Order items are snapshots (title, label, SKU, price, image): old invoices never change
- `inventory_movements` audit log + `order_events` timeline with actor ids
- UUIDv7 keys: time-sortable

## Q5. Security and roles

- `role` field has `input: false`: sign-up can't set it
- Proxy only checks the cookie exists (fast); `requireRole` in every page and action does the real check
- Server actions are public endpoints → check role inside each one
- `/setup` needs `SETUP_TOKEN` in production; refuses if an admin exists
- Guest order page: only the browser that placed it (httpOnly cookie) or the owner
- Revalidate endpoint: bearer secret compared with `timingSafeEqual`

## If they ask "what would you improve?"

- Online payments (SSLCommerz, bKash) and courier booking are Phase 2; tables are ready
- Integration tests for `placeOrder` against a real Postgres (concurrent checkouts)
- Remove the demo accounts before a real launch
- Order numbers use `Math.random`; fine with retries, but a DB sequence would be cleaner
