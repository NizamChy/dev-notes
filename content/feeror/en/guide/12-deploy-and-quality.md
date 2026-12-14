---
title: "Deployment, CI and tests"
summary: "Two Vercel projects on one Neon database, a CI that needs no secrets, and Vitest for the business rules."
---

## Two Vercel projects

| Project | Root | URL |
| --- | --- | --- |
| `feeror-store` | `apps/web` | https://feeror.com |
| `feeror-admin` | `apps/admin` | https://admin.feeror.com |

Both build from `main` and share one Neon database. Environment variables (names only):

- both: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `REVALIDATE_SECRET`, `BETTER_AUTH_URL`
- storefront: `NEXT_PUBLIC_SITE_URL`
- admin: `STOREFRONT_URL` (and `SETUP_TOKEN` to allow `/setup` in production)

`BETTER_AUTH_URL` differs per app: each app's auth runs on its own domain and cookies are scoped to that domain, so a customer session on `feeror.com` is not an admin session on `admin.feeror.com`.

Why a separate admin domain: the admin can be locked down on its own, its code never ships to shoppers, and an admin deploy cannot break the store.

Turborepo is told about these variables (`globalEnv` in `turbo.json`) so a change in them invalidates the build cache.

## Migrations and seed

```bash
npm run db:generate   # drizzle-kit: migration from schema changes
npm run db:migrate    # apply
npm run db:seed       # demo catalog (6 categories, 14 products, 160 variants)
```

Migrations are SQL files in `packages/db/migrations`, checked into git.

## CI

```yaml
# .github/workflows/ci.yml
# Production builds run on Vercel, which holds the database and auth secrets.
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      # ...
      - run: npm ci
      - run: npm run typecheck
      - run: npm run lint
      - run: npm test
```

The CI has no secrets at all. That works because the DB client is lazy (section 5) and the tests only cover pure functions.

## Unit tests

`packages/core/src/core.test.ts` (Vitest) covers the hand-built commerce rules the ADR said need tests:

- pricing: ৳70 inside Dhaka, ৳130 outside, free from ৳2,500, integer totals, discount capped at subtotal
- cart: safe parsing, merging duplicates, keeping good lines when one is bad, refusing over-limit adds
- helpers: 8 divisions and 64 districts, BD phone normalisation, slugify
- order status: only forward moves, restock only on cancel and return
- category tree: nesting, flattening, ancestry, surviving cycles

The checkout transaction itself is not unit-tested (it needs a real database). E2E tests are on the Phase 4 roadmap.

## Wishlist (a small client-side piece)

The wishlist is not in the database. It lives in `localStorage` (key `feeror:wishlist`) and is read with `useSyncExternalStore`, listening to a custom event and the `storage` event so other tabs stay in sync.
