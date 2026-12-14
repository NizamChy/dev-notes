---
title: "Test data: catalog file, builder, আর shared demo"
summary: "জানা slug এক file এ, unique tag সহ buildShopper(), PLACE_ORDERS, আর stock ফুরিয়ে গেলে server response কে বিশ্বাস।"
---

## জানা data এক file এ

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

Spec কখনো slug বা title hard-code করে না। অন্য shop এ kit লাগাতে হলে একটা file edit করলেই হয়। প্রতিটা product এর **একটাই কাজ**, তাই checkout test stock খরচ করলেও bag test ভাঙে না।

## Fresh data এর builder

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

- **Default এ valid**, তাই happy-path test এ কোনো setup লাগে না।
- **শুধু দরকারিটা override**: validation test `buildShopper({ phone: '12345' })` use করে, উদ্দেশ্যটা পড়েই বোঝা যায়।
- প্রতিটা call এ **unique tag**, তাই parallel test কখনো ধাক্কা খায় না, আর admin এ test order খুঁজে (আর মুছে) ফেলা সহজ।
- `bdMobile()` valid বাংলাদেশি mobile বানায়: `01` + 3-9 এর একটা digit + 8 digit।
- `shopper` fixture যে test চায় তাকে একটা fresh shopper দেয়।

## Shop কে order দিয়ে ভরে না ফেলা

```ts
// tests/storefront/checkout.spec.ts
test.skip(!env.placeOrders, 'PLACE_ORDERS=false: stopping before a real order is created.');
await checkout.placeOrder();
```

Test পুরো form fill আর check করে, `PLACE_ORDERS` false হলে শুধু শেষ click টা skip করে। CI তে এটা **default এ off**; হাতে চালানো `workflow_dispatch` run এ on করার checkbox আছে।

## Shared demo, cached page

Demo টা shared, তাই অন্য run order দিলে stock কমে, আর product page cache হতে পারে। যে size *দেখতে* stock এ আছে, সেটা হয়তো আগেই sold out। তাই checkout setup page কে বিশ্বাস করে না:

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

- `waitForResponse` click এর **আগে** বানানো, তাই response miss হয় না।
- Server এর add-to-bag response ই সত্য: "Added to your bag." notice আসলে শেষ; না আসলে পরের size try।

## API testing নিয়ে

Kit এ **আলাদা API test layer নেই**: কোনো spec Playwright এর `request` fixture use করে না। Network এর কাজ শুধু উপরের `waitForResponse`। Interview এ জিজ্ঞেস করলে সত্যিটা বলো; API test (বা API দিয়ে setup data) যোগ করা হলো পরের step, kit আগে থেকেই করে এমন না।
