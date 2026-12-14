---
title: "Deployment, CI ar test"
summary: "Ekta Neon database er upor duita Vercel project, secret chara CI, ar business rule er jonno Vitest."
---

## Duita Vercel project

| Project | Root | URL |
| --- | --- | --- |
| `feeror-store` | `apps/web` | https://feeror.com |
| `feeror-admin` | `apps/admin` | https://admin.feeror.com |

Duita-i `main` theke build hoy ar ekta Neon database share kore. Environment variable (shudhu nam):

- duitai: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `REVALIDATE_SECRET`, `BETTER_AUTH_URL`
- storefront: `NEXT_PUBLIC_SITE_URL`
- admin: `STOREFRONT_URL` (ar production e `/setup` allow korte `SETUP_TOKEN`)

`BETTER_AUTH_URL` protita app e alada: protita app er auth nijer domain e chole ar cookie oi domain e scoped, tai `feeror.com` er customer session `admin.feeror.com` e admin session na.

Alada admin domain keno: admin ke alada kore lock kora jay, tar code kokhono shopper er kache jay na, ar admin deploy store bhangte pare na.

Turborepo ke ei variable gulor kotha bola ache (`turbo.json` e `globalEnv`), tai egulo bodlale build cache invalid hoy.

## Migration ar seed

```bash
npm run db:generate   # drizzle-kit: migration from schema changes
npm run db:migrate    # apply
npm run db:seed       # demo catalog (6 categories, 14 products, 160 variants)
```

Migration gulo `packages/db/migrations` e SQL file, git e rakha.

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

CI te kono secret-i nai. Eta kaj kore karon DB client lazy (section 5) ar test shudhu pure function cover kore.

## Unit test

`packages/core/src/core.test.ts` (Vitest) oi haate banano commerce rule gulo cover kore, ja ADR bolechilo test lagbe:

- pricing: Dhaka te ৳70, baire ৳130, ৳2,500 theke free, integer total, discount subtotal e cap
- cart: safe parse, duplicate merge, ekta kharap line thakleo bhalo gulo rakha, limit er beshi add refuse
- helper: 8 division ar 64 district, BD phone normalise, slugify
- order status: shudhu shamner dike move, restock shudhu cancel ar return e
- category tree: nesting, flatten, ancestry, cycle thakleo tika

Checkout transaction nije unit test kora na (ashol database lage). E2E test Phase 4 roadmap e.

## Wishlist (chhoto client-side ongsho)

Wishlist database e na. Eta thake `localStorage` e (key `feeror:wishlist`), pora hoy `useSyncExternalStore` diye, ekta custom event ar `storage` event shune, tai onno tab o sync thake.
