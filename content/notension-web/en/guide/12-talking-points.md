---
title: "Talking points: explaining NoTension in an interview"
summary: "A 30-second pitch, the decisions worth defending, the trade-offs, and what you'd do next."
---

## 30-second pitch

> "NoTension is a multi-service marketplace for Bangladesh: grocery, medicine, food, fashion, doctor booking and local services in one Next.js 16 site. It's a Turborepo monorepo with a Hono API on Drizzle and Postgres/PostGIS. Both apps build against one Zod contract package, so the API can't drift from what the UI expects. Prices are always computed on the server, auth is phone OTP with Better Auth and role-based access for staff, and a demo mode built into the axios adapter keeps the site usable even when the API is down."

## Decisions worth explaining

1. **Rebuild the backend behind the same contract.** The new API answers the old paths with the old shapes, module by module. The UI kept working the whole time; parity tests prove it.
2. **One Zod contract, three uses.** Request validation in the API, typed responses in handlers, runtime checks in the browser (strict in dev, warn in prod).
3. **Server-side pricing.** The client's totals are ignored. The same `orderTotals` function runs on both sides, so what you see is what is saved.
4. **One `store` table with a `module` enum** and a PostGIS generated `location` column with a GiST index. Nearest-store is one SQL query in metres.
5. **Concurrency handled in the database.** Order codes from sequences, the order + lines in one transaction, doctor serials under `SELECT ... FOR UPDATE`.
6. **Proxy through the web domain** so the session cookie is first-party.
7. **Security in layers.** HTTP-only session cookie, store-scoped roles with a CHECK constraint, no echoed OTP for staff, protected super admins.
8. **Demo mode with safe writes.** Reads fall back on any server error; writes only when the request surely never arrived.
9. **Incremental migration.** Redux → Zustand and JS → TypeScript in many small PRs, with saved browser data migrated instead of wiped.

## Trade-offs to admit

- Keeping legacy field names (`paymet_method`, `min_purchage_amount`) is ugly, but it let the UI stay unchanged during the move. Cleaning them up is a separate step.
- In warn mode the web app returns unvalidated data in production: availability is chosen over strictness.
- Demo orders and bookings live in memory and vanish on reload.
- The README lists known gaps: latitude/longitude stored twice in the session store and sent swapped by one hook (fixing it needs a data migration), an `NEXT_PUBLIC_` SMS key that should move server-side, and no online payment yet (the payment method is only recorded).

## What next

From the README roadmap: a payment gateway (SSLCommerz / bKash / Nagad), order status notifications with background jobs, file uploads to object storage, customers cancelling their own orders, and real All Care booking.

## Numbers you can quote

- 6 customer modules + admin panel with 12 roles.
- API, web and shared package all TypeScript; CI runs lint, typecheck, unit tests, build and Playwright on every PR.
- ~570 commits, most through pull requests.
