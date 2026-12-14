---
title: "Test data: catalog file, builders, and a shared demo"
summary: "Known slugs in one file, buildShopper() with a unique tag, PLACE_ORDERS, and trusting the server response when stock runs out."
---

## Known data in one file

```ts
// src/data/catalog.ts
export const products = {
  /** Multi-colour shirt: used for variant selection. */
  oxfordShirt: { slug: 'oxford-cotton-shirt', title: 'Oxford Cotton Shirt', colours: ['White', 'Sky', 'Navy'] },
  /** Bag flow (quantity changes). No test ever orders it, so its stock stays as seeded. */
  bagItem: { slug: 'heavyweight-essential-tee', title: 'Heavyweight Essential Tee', colours: [] },
  /** Checkout flow: placing orders uses up its stock on the shared demo. */
  checkoutItem: { slug: 'pocket-tee', title: 'Pocket Tee', colours: [] },
  // ...
} satisfies Record<string, ProductRef>;
```

Specs never hard-code slugs or titles. Pointing the kit at another shop means editing one file. Each product also has **one job**, so the checkout test using up stock never breaks the bag test.

## Builders for fresh data

```ts
// src/data/shoppers.ts
export function uniqueTag(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 4)}`;
}

export function buildShopper(overrides: Partial<Shopper> = {}): Shopper {
  const tag = uniqueTag();
  return {
    fullName: 'Playwright Test',
    phone: bdMobile(),
    email: `e2e+${tag}@example.com`,
    // division, district, area ...
    address: `House 1, Road 2 (automated test ${tag})`,
    note: `Automated E2E test order ${tag}. Please ignore.`,
    ...overrides,
  };
}
```

- **Valid by default**, so a happy-path test needs zero setup.
- **Override only what matters**: the validation test uses `buildShopper({ phone: '12345' })`, which makes the intent obvious.
- **Unique tag** on every call, so parallel tests never collide and test orders are easy to find (and clean up) in the admin.
- `bdMobile()` generates a valid Bangladeshi mobile: `01` + a digit 3-9 + 8 digits.
- The `shopper` fixture gives a fresh one to any test that asks.

## Not filling the shop with orders

```ts
// tests/storefront/checkout.spec.ts
test.skip(!env.placeOrders, 'PLACE_ORDERS=false: stopping before a real order is created.');
await checkout.placeOrder();
```

The test still fills and checks the whole form, then skips only the final click when `PLACE_ORDERS` is false. On CI it is **off by default**; a manual `workflow_dispatch` run has a checkbox to turn it on.

## Shared demo, cached pages

The demo is shared, so stock goes down as other runs place orders, and product pages can be cached. A size that *looks* in stock may already be sold out. So the checkout setup does not trust the page:

```ts
// src/pages/store/ProductPage.ts
for (const label of await enabled.allInnerTexts()) {
  const size = label.trim();
  await this.chooseSize(size);
  const response = this.page.waitForResponse((r) => r.request().method() === 'POST');
  await this.addToBagButton.click();
  await response;
  await expect(this.addToBagButton).not.toHaveText('Adding…');
  if (await this.addedNotice.isVisible()) return size;
}
throw new Error('Every size of this product is sold out.');
```

- `waitForResponse` is created **before** the click, so the response can't be missed.
- The server's add-to-bag response is the source of truth: if the "Added to your bag." notice appears, done; if not, try the next size.

## About API testing

The kit has **no separate API test layer**: no specs use Playwright's `request` fixture. Its only network work is the `waitForResponse` above. If asked in an interview, say so honestly; adding API tests (or API-based setup data) is a natural next step, not something the kit already does.
