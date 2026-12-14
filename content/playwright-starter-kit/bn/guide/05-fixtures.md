---
title: "Custom fixture: page object test এ inject"
summary: "test.extend প্রতিটা page object আর একটা fresh shopper কে test এর argument বানায়। Slug লাগে এমন page এর জন্য factory, আর signed-in spec এর জন্য customerTest।"
---

Fixture ছাড়া প্রতিটা test boilerplate দিয়ে শুরু হয়: `const bag = new BagPage(page); const checkout = new CheckoutPage(page); ...`। Kit এটা একটা file এ নিয়ে গেছে।

```ts
// src/fixtures/index.ts
export const test = base.extend<Pages & Data>({
  home: async ({ page }, use) => use(new HomePage(page)),
  shop: async ({ page }, use) => use(new CatalogPage(page)),
  productPage: async ({ page }, use) => use((slug) => new ProductPage(page, slug)),
  categoryPage: async ({ page }, use) => use((slug) => CatalogPage.category(page, slug)),
  bag: async ({ page }, use) => use(new BagPage(page)),
  checkout: async ({ page }, use) => use(new CheckoutPage(page)),
  // ... every other page object
  // eslint-disable-next-line no-empty-pattern
  shopper: async ({}, use) => use(buildShopper()),
});
```

এখন test শুধু যা লাগে তার নাম নেয়:

```ts
// tests/storefront/checkout.spec.ts
test('places a COD order as a guest', async ({ checkout, orderConfirmation, shopper }) => {
```

## Fixture কীভাবে কাজ করে

- Fixture একটা function: `async ({ otherFixtures }, use) => { ...setup; await use(value); ...teardown }`।
- Fixture **lazy**: test `adminProducts` না চাইলে ওই object কখনো বানানো হয় না।
- প্রতিটা test নিজের instance পায়, ওই test এর নিজের `page` এর সাথে বাঁধা।
- Fixture একটা আরেকটার উপর নির্ভর করতে পারে: এগুলো সব Playwright এর built-in `page` এর উপর।
- `shopper` কিছুর উপর নির্ভর করে না, তাই `{}` (ESLint comment সহ, কারণ খালি pattern সাধারণত flag হয়)।

## Factory fixture

`productPage` আর `categoryPage` এ slug লাগে, যেটা শুধু test জানে। তাই fixture object না দিয়ে একটা **function** দেয়:

```ts
// tests/storefront/bag.spec.ts
const product = await productPage(slug).goto();
```

## আরেকটা test object: customerTest

```ts
// src/fixtures/index.ts
export const customerTest = test.extend({
  // eslint-disable-next-line no-empty-pattern
  storageState: async ({}, use) => use(authFile.customer),
});
```

`storageState` Playwright এর built-in option, fixture হিসেবে পাওয়া যায়। এটা override করলে `customerTest` use করা প্রতিটা test customer এর save করা cookie নিয়ে শুরু হয়। Storefront test **default এ guest**; spec নিজে opt in করে:

```ts
// tests/storefront/auth.spec.ts
customerTest('lands on the account page without logging in', async ({ account }) => {
  await account.goto();
  await expect(account.ordersHeading).toBeVisible();
});
```

## Spec এর জন্য একটা import

```ts
// src/fixtures/index.ts
export { env, expect };
```

Spec `test`, `customerTest`, `expect` আর `env` `@fixtures` থেকে import করে, কখনো `@playwright/test` থেকে না। না হলে page object ছাড়া plain `test` পেত।
