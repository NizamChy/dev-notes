---
title: "Kit ta ki, ar kivabe shajano"
summary: "Je kono project e copy kore chalano jay emon E2E suite, ekta Next.js shop demo er upor 20 ta real test. Stack ar folder er map."
---

Playwright Starter Kit holo ekta **Playwright + TypeScript end-to-end test suite**. Eta je kono web project e copy kore oi din e CI te real E2E test chalu korar jonno banano.

Eta khelna na. Er shathe ashe **20 ta chalu test**, ekta real Next.js shop er upor (public ShopForge demo: ekta storefront ar alada ekta admin). Tai nijer app e lagano r age protiti pattern cholte dekha jay.

- `@playwright/test`, TypeScript (strict mode)
- Local setting er jonno `dotenv`
- ESLint (`typescript-eslint` type-aware + `eslint-plugin-playwright`) ar Prettier
- GitHub Actions: ekta lint job, 4 ta shard, ekta merge kora HTML report
- Node.js 20 ba tar upore (`"engines": { "node": ">=20" }`)

## Folder er map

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

Mul idea ta ei bhag: **`src/` e framework** (page e kivabe jabo, data, config), ar **`tests/` e shudhu scenario**. "Kivabe" ta onno jaygay thake bole spec ta user story er moto pora jay.

## 20 ta test ki cover kore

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

Spec e `../../src/fixtures/index` na likhe `import { expect, test } from '@fixtures'` lekha hoy. Playwright nijei ei `tsconfig` path resolve kore, alada bundler setup lage na.
