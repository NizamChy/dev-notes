---
title: "Viva questions"
summary: "Questions an interviewer is likely to ask about this project, with short answers."
---

**Q: Why Hono and not Express?**
Hono is built on the web-standard `Request`/`Response`. The same app runs on Node locally (`@hono/node-server`) and as a Vercel function without changes. It's small, fast, and typed end to end with `zValidator`.

**Q: Why does the frontend call `/api-proxy/...` instead of the API URL?**
So the HTTP-only session cookie is first-party (same domain as the site). Third-party cookies are blocked by many browsers. It also avoids CORS preflights.

**Q: How do you find the nearest store?**
`store.location` is a PostGIS `geography` point generated from latitude/longitude, with a GiST index. The query filters by district and orders by `ST_Distance(location, point)`, which returns metres.

**Q: The browser sends a total in the order body. Do you use it?**
No. The API reloads the items from that store, checks availability and per-order limits, and computes subtotal, discount and delivery charge with the shared `orderTotals`. Browser numbers are ignored.

**Q: How do you avoid two orders getting the same code?**
The number comes from a Postgres sequence (`nextval`), which is atomic. The order and its lines are inserted in one transaction.

**Q: Two patients book the last serial at the same time. What happens?**
The booking runs in a transaction that first locks the chamber row with `SELECT ... FOR UPDATE`. The second request waits, then sees the slot is full and gets "All serials for this slot are booked".

**Q: Why does `order_item` copy the product title and price?**
It's a snapshot. If the store renames a product or changes its price later, old orders must still show what was actually sold.

**Q: How is a store manager stopped from editing another store?**
`user_role` rows for merchant roles carry a `store_id` (enforced by a CHECK constraint). `hasRole` only accepts a store role when its `store_id` matches the store in the route. `super_admin` passes everything.

**Q: Without an SMS provider the OTP is returned in the response. Isn't that dangerous?**
It's demo behaviour, and it's blocked for any account with a non-customer role (`hasStaffRole` throws FORBIDDEN). Staff use phone + password instead.

**Q: TanStack Query or Zustand: how do you choose?**
Server data (stores, orders) goes in TanStack Query: caching, refetching, invalidation. Browser-only state (cart, session, location, theme) goes in Zustand with `persist`.

**Q: How did you remove Redux without losing users' carts?**
The Zustand stores use a storage wrapper that, when the new key is empty, builds state from the old `persist:root` Redux data. After all stores are saved under new keys the old keys are removed. Hydration never throws.

**Q: How does demo mode decide to fall back?**
It's a custom axios adapter. For GET: no response or 5xx → demo data. For writes: only 502/503 or a network error, because a 500 might mean the write already happened. 4xx always reaches the user.

**Q: What is the shared contract for?**
One set of Zod schemas in `packages/shared` used by the API (validation + types), the web app (runtime checks) and tests (parity + contract checks). A field change shows up as a type error on both sides.

**Q: How do tests run without a database server?**
PGlite: Postgres compiled to WebAssembly, with PostGIS, running in memory inside Vitest. Same Drizzle query builder as production.

**Q: Why are ids 24-char hex strings?**
To match the old backend's MongoDB ObjectId format, so existing URLs and carts saved in browsers keep working.

**Q: What would you improve first?**
Move the SMS key server-side, restrict the Maps key, fix the swapped lat/lng with a data migration, add a real payment gateway, and replace legacy field names once every client is on the new API.
