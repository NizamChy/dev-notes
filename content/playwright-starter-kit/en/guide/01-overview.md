---
title: "What the kit is, and how it is laid out"
summary: "A copy-into-any-project E2E suite with 20 real tests against a Next.js shop demo. The stack and the folder map."
---

The Playwright Starter Kit is a **Playwright + TypeScript end-to-end test suite** meant to be copied into a web project so it has real E2E tests running in CI the same day.

It is not a toy. It ships with **20 working tests** against a real Next.js shop (the public ShopForge demo: a storefront and a separate admin), so every pattern can be seen running before you point it at your own app.

- `@playwright/test` with TypeScript (strict mode)
- `dotenv` for local settings
- ESLint (`typescript-eslint` type-aware + `eslint-plugin-playwright`) and Prettier
- GitHub Actions: a lint job, 4 shards, one merged HTML report
- Node.js 20 or newer (`"engines": { "node": ">=20" }`)

## Folder map

```text
.github/workflows/playwright.yml   CI: lint, 4 shards, merged HTML report
playwright.config.ts               projects: setup, storefront, admin
.env.example                       every setting, documented
src/
  config/env.ts                    environment presets + typed `env` + auth file paths
  fixtures/index.ts                `test`, `customerTest`, `expect`, `env`
  helpers/auth.ts                  loginCustomer / loginAdmin
  data/catalog.ts                  known products, categories, search terms
  data/shoppers.ts                 buildShopper(), bdMobile(), uniqueTag()
  components/StoreHeader.ts        component object shared by storefront pages
  pages/BasePage.ts                goto(), expectLoaded(), heading()
  pages/store/                     Home, Catalog, Product, Wishlist, Bag, Checkout ...
  pages/admin/                     Login, Dashboard, Orders, OrderDetail, Products
tests/
  setup/auth.setup.ts              logs in each role once, saves .auth/*.json
  storefront/*.spec.ts             8 spec files
  admin/*.spec.ts                  3 spec files
```

The split is the main idea: **`src/` holds the framework** (how to reach pages, data, config) and **`tests/` holds only the scenarios**. A spec reads like a user story because the "how" lives somewhere else.

## What the 20 tests cover

| Area | Specs |
| --- | --- |
| Storefront | home, category browsing, product variants, search, wishlist, bag, Cash on Delivery checkout, sign in |
| Admin | dashboard, orders (list, detail, search), products |

## Path aliases

```json
// tsconfig.json
"paths": {
  "@fixtures": ["./src/fixtures/index.ts"],
  "@config/*": ["./src/config/*"],
  "@data/*": ["./src/data/*"],
  "@helpers/*": ["./src/helpers/*"],
  "@pages/*": ["./src/pages/*"]
}
```

Specs write `import { expect, test } from '@fixtures'` instead of `../../src/fixtures/index`. Playwright resolves these `tsconfig` paths itself, with no extra bundler setup.
