---
title: "Kit টা কী, আর কীভাবে সাজানো"
summary: "যেকোনো project এ copy করে চালানো যায় এমন E2E suite, একটা Next.js shop demo এর উপর 20টা real test। Stack আর folder এর map।"
---

Playwright Starter Kit হলো একটা **Playwright + TypeScript end-to-end test suite**। এটা যেকোনো web project এ copy করে সেদিনই CI তে real E2E test চালু করার জন্য বানানো।

এটা খেলনা না। এর সাথে আসে **20টা চালু test**, একটা real Next.js shop এর উপর (public ShopForge demo: একটা storefront আর আলাদা একটা admin)। তাই নিজের app এ লাগানোর আগে প্রতিটা pattern চলতে দেখা যায়।

- `@playwright/test`, TypeScript (strict mode)
- Local setting এর জন্য `dotenv`
- ESLint (`typescript-eslint` type-aware + `eslint-plugin-playwright`) আর Prettier
- GitHub Actions: একটা lint job, 4টা shard, একটা merge করা HTML report
- Node.js 20 বা তার উপরে (`"engines": { "node": ">=20" }`)

## Folder এর map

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

মূল idea এই ভাগটা: **`src/` এ framework** (page এ কীভাবে যাব, data, config), আর **`tests/` এ শুধু scenario**। "কীভাবে" অন্য জায়গায় থাকে বলে spec টা user story এর মতো পড়া যায়।

## 20টা test কী cover করে

| Area | Spec |
| --- | --- |
| Storefront | home, category browsing, product variant, search, wishlist, bag, Cash on Delivery checkout, sign in |
| Admin | dashboard, orders (list, detail, search), products |

## Path alias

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

Spec এ `../../src/fixtures/index` না লিখে `import { expect, test } from '@fixtures'` লেখা হয়। Playwright নিজেই এই `tsconfig` path resolve করে, আলাদা bundler setup লাগে না।
