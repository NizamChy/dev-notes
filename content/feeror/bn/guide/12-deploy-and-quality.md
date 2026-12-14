---
title: "Deployment, CI আর test"
summary: "একটা Neon database-এর উপর দুইটা Vercel project, secret ছাড়া CI, আর business rule-এর জন্য Vitest।"
---

## দুইটা Vercel project

| Project | Root | URL |
| --- | --- | --- |
| `feeror-store` | `apps/web` | https://feeror.com |
| `feeror-admin` | `apps/admin` | https://admin.feeror.com |

দুইটাই `main` থেকে build হয় আর একটা Neon database share করে। Environment variable (শুধু নাম):

- দুইটাতেই: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `REVALIDATE_SECRET`, `BETTER_AUTH_URL`
- storefront: `NEXT_PUBLIC_SITE_URL`
- admin: `STOREFRONT_URL` (আর production-এ `/setup` allow করতে `SETUP_TOKEN`)

`BETTER_AUTH_URL` প্রতিটা app-এ আলাদা: প্রতিটা app-এর auth নিজের domain-এ চলে আর cookie ওই domain-এ scoped, তাই `feeror.com`-এর customer session `admin.feeror.com`-এ admin session না।

আলাদা admin domain কেন: admin-কে আলাদা করে lock করা যায়, তার code কখনো shopper-এর কাছে যায় না, আর admin deploy store ভাঙতে পারে না।

Turborepo-কে এই variable গুলোর কথা বলা আছে (`turbo.json`-এ `globalEnv`), তাই এগুলো বদলালে build cache invalid হয়।

## Migration আর seed

```bash
npm run db:generate   # drizzle-kit: migration from schema changes
npm run db:migrate    # apply
npm run db:seed       # demo catalog (6 categories, 14 products, 160 variants)
```

Migration গুলো `packages/db/migrations`-এ SQL file, git-এ রাখা।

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

CI-তে কোনো secret-ই নেই। এটা কাজ করে কারণ DB client lazy (section 5) আর test শুধু pure function cover করে।

## Unit test

`packages/core/src/core.test.ts` (Vitest) ওই হাতে বানানো commerce rule গুলো cover করে, যা ADR বলেছিল test লাগবে:

- pricing: Dhaka-তে ৳70, বাইরে ৳130, ৳2,500 থেকে free, integer total, discount subtotal-এ cap
- cart: safe parse, duplicate merge, একটা খারাপ line থাকলেও ভালোগুলো রাখা, limit-এর বেশি add refuse
- helper: 8টা division আর 64টা district, BD phone normalise, slugify
- order status: শুধু সামনের দিকে move, restock শুধু cancel আর return-এ
- category tree: nesting, flatten, ancestry, cycle থাকলেও টিকে থাকা

Checkout transaction নিজে unit test করা না (আসল database লাগে)। E2E test Phase 4 roadmap-এ।

## Wishlist (ছোট client-side অংশ)

Wishlist database-এ না। এটা থাকে `localStorage`-এ (key `feeror:wishlist`), পড়া হয় `useSyncExternalStore` দিয়ে, একটা custom event আর `storage` event শুনে, তাই অন্য tab-ও sync থাকে।
