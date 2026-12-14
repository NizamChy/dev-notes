---
title: "Page object: BasePage, StorePage, AdminPage আর একটা header component"
summary: "Shared base এর উপর প্রতিটা page এর একটা class, একটা reusable component object, আর নিয়ম: business assertion spec এর কাজ।"
---

## Base class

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

- প্রতিটা page একটা `path` দেয় আর `expectLoaded()` লিখতে বাধ্য: **একটা assertion যেটা প্রমাণ করে page render হয়েছে**। `goto()` সবসময় এটা call করে, তাই test কখনো অর্ধেক load হওয়া page এ কাজ করে না।
- `goto()` `this` return করে (subclass type এ), তাই spec এ `const product = await productPage(slug).goto();` লেখা যায়।
- `goto(query)` query string নেয়: `shop.goto('?q=...')`, `adminOrders.goto('?status=pending')`।

## দুইটা পরিবার

```text
BasePage
├── StorePage   (adds `header: StoreHeader`)
│     Home, Catalog, Product, Wishlist, Bag, Checkout, OrderConfirmation, SignIn, Account
└── AdminPage   (adds sidebar, read-only banner, sign-out, pageSearch(), navigate())
      Dashboard, Orders, OrderDetail, Products
AdminLoginPage extends BasePage directly (no sidebar before login)
```

## Component object

Storefront এর header (nav, search, bag, wishlist, account) প্রতিটা page এ আছে, তাই এটা page না, **component**:

```ts
// src/components/StoreHeader.ts
this.bagLink = page.getByRole('link', { name: /^Bag, \d+ items?$/ });

async expectBagCount(n: number): Promise<void> {
  await expect(this.bagLink).toHaveAccessibleName(`Bag, ${n} items`);
}
```

যেকোনো storefront page এটা free তে পায়: `product.header.expectBagCount(1)`, `bag.header.expectBagCount(0)`। এটা না থাকলে প্রতিটা page object এ একই header locator copy করতে হতো।

## Parameter সহ page object

```ts
// src/pages/store/CatalogPage.ts
constructor(page: Page, protected readonly path: string = '/shop') { ... }

static category(page: Page, slug: string): CatalogPage {
  return new CatalogPage(page, `/c/${slug}`);
}
```

`/shop` আর `/c/<slug>` দেখতে একই রকম, তাই একটা class এ দুইটা চলে। `ProductPage` একটা `slug` নিয়ে `/p/${slug}` বানায়।

## Kit এর নিয়ম

- Page object দেয় **locator** আর **user action**। Business assertion ("bag এ 2টা item") থাকে spec এ।
- Page object এর ভিতরে `expect` শুধু "ready" wait এর জন্য, যেমন `chooseColour()` button এ `aria-pressed="true"` আসা পর্যন্ত wait করে।
- Locator constructor এ একবার `readonly` field হিসেবে বানানো হয়। যেটায় value লাগে, সেটা method: `card(title)`, `line(title)`, `row(title)`।
- Locator lazy। Constructor এ `page.getByRole(...)` বানালে page এ কিছু হয় না; খোঁজা হয় action/assert এর সময়।

## নতুন page যোগ করা

README তে 3টা step: `StorePage` extend করে class লেখো (path, locator, `expectLoaded`, action), `src/fixtures/index.ts` এ register করো, তারপর spec এ fixture হিসেবে use করো।
