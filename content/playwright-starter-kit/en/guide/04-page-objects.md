---
title: "Page objects: BasePage, StorePage, AdminPage and a header component"
summary: "One class per page on a shared base, a reusable component object, and the rule that specs own the business assertions."
---

## The base class

```ts
// src/pages/BasePage.ts
export abstract class BasePage {
  /** Path relative to baseURL, e.g. "/bag". */
  protected abstract readonly path: string;

  constructor(readonly page: Page) {}

  async goto(query = ''): Promise<this> {
    await this.page.goto(`${this.path}${query}`);
    await this.expectLoaded();
    return this;
  }

  abstract expectLoaded(): Promise<void>;

  heading(name?: string | RegExp): Locator {
    return this.page.getByRole('heading', { level: 1, ...(name ? { name } : {}) });
  }
}
```

- Every page sets a `path` and must implement `expectLoaded()`: the **one assertion that proves the page rendered**. `goto()` always calls it, so a test never acts on a half-loaded page.
- `goto()` returns `this` (typed as the subclass), so a spec can write `const product = await productPage(slug).goto();` and keep chaining.
- `goto(query)` takes a query string: `shop.goto('?q=...')`, `adminOrders.goto('?status=pending')`.

## Two families

```text
BasePage
├── StorePage   (adds `header: StoreHeader`)
│     Home, Catalog, Product, Wishlist, Bag, Checkout, OrderConfirmation, SignIn, Account
└── AdminPage   (adds sidebar, read-only banner, sign-out, pageSearch(), navigate())
      Dashboard, Orders, OrderDetail, Products
AdminLoginPage extends BasePage directly (no sidebar before login)
```

## A component object

The storefront header (nav, search, bag, wishlist, account) appears on every page, so it is a **component**, not a page:

```ts
// src/components/StoreHeader.ts
this.bagLink = page.getByRole('link', { name: /^Bag, \d+ items?$/ });

async expectBagCount(n: number): Promise<void> {
  await expect(this.bagLink).toHaveAccessibleName(`Bag, ${n} items`);
}
```

Any storefront page gets it for free: `product.header.expectBagCount(1)`, `bag.header.expectBagCount(0)`. Without it, every page object would copy the same header locators.

## A page object with a parameter

```ts
// src/pages/store/CatalogPage.ts
constructor(page: Page, protected readonly path: string = '/shop') { ... }

static category(page: Page, slug: string): CatalogPage {
  return new CatalogPage(page, `/c/${slug}`);
}
```

`/shop` and `/c/<slug>` look the same, so one class serves both. `ProductPage` takes a `slug` and builds `/p/${slug}`.

## Conventions the kit follows

- Page objects expose **locators** and **user actions**. Business assertions ("the bag has 2 items") live in the spec.
- The only `expect` calls inside page objects are "ready" waits, for example `chooseColour()` waits until the button has `aria-pressed="true"`.
- Locators are created once in the constructor as `readonly` fields. Locators that need a value are methods: `card(title)`, `line(title)`, `row(title)`.
- Locators are lazy. Creating `page.getByRole(...)` in the constructor does not touch the page; the lookup happens at action/assert time.

## Adding a new page

The README shows the 3 steps: write a class that extends `StorePage` (path, locators, `expectLoaded`, actions), register it in `src/fixtures/index.ts`, then use it as a fixture in a spec.
