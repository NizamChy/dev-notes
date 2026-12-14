---
title: "Page object: BasePage, StorePage, AdminPage ar ekta header component"
summary: "Shared base er upor protiti page er ekta class, ekta reusable component object, ar niyom: business assertion spec er kaj."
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

- Protiti page ekta `path` dey ar `expectLoaded()` likhte baddho: **ekta assertion je proman kore page render hoyeche**. `goto()` shob shomoy eta call kore, tai test kokhono adha-load page e kaj kore na.
- `goto()` `this` return kore (subclass type e), tai spec e `const product = await productPage(slug).goto();` lekha jay.
- `goto(query)` query string ney: `shop.goto('?q=...')`, `adminOrders.goto('?status=pending')`.

## Duita poribar

```text
BasePage
├── StorePage   (adds `header: StoreHeader`)
│     Home, Catalog, Product, Wishlist, Bag, Checkout, OrderConfirmation, SignIn, Account
└── AdminPage   (adds sidebar, read-only banner, sign-out, pageSearch(), navigate())
      Dashboard, Orders, OrderDetail, Products
AdminLoginPage extends BasePage directly (no sidebar before login)
```

## Component object

Storefront er header (nav, search, bag, wishlist, account) protiti page e ache, tai eta page na, **component**:

```ts
// src/components/StoreHeader.ts
this.bagLink = page.getByRole('link', { name: /^Bag, \d+ items?$/ });

async expectBagCount(n: number): Promise<void> {
  await expect(this.bagLink).toHaveAccessibleName(`Bag, ${n} items`);
}
```

Je kono storefront page eta free te pay: `product.header.expectBagCount(1)`, `bag.header.expectBagCount(0)`. Eta na thakle protiti page object e eki header locator copy korte hoto.

## Parameter shoho page object

```ts
// src/pages/store/CatalogPage.ts
constructor(page: Page, protected readonly path: string = '/shop') { ... }

static category(page: Page, slug: string): CatalogPage {
  return new CatalogPage(page, `/c/${slug}`);
}
```

`/shop` ar `/c/<slug>` dekhte eki rokom, tai ekta class e duita chole. `ProductPage` ekta `slug` niye `/p/${slug}` banay.

## Kit er niyom

- Page object dey **locator** ar **user action**. Business assertion ("bag e 2 ta item") thake spec e.
- Page object er bhitore `expect` shudhu "ready" wait er jonno, jemon `chooseColour()` button e `aria-pressed="true"` asha porjonto wait kore.
- Locator constructor e ekbar `readonly` field hishebe banano hoy. Jeta value lage, sheta method: `card(title)`, `line(title)`, `row(title)`.
- Locator lazy. Constructor e `page.getByRole(...)` banale page e kichu hoy na; khoja hoy action/assert er shomoy.

## Notun page jog kora

README te 3 step: `StorePage` extend kore class lekho (path, locator, `expectLoaded`, action), `src/fixtures/index.ts` e register koro, tarpor spec e fixture hishebe use koro.
