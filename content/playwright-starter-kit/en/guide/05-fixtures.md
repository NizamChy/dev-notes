---
title: "Custom fixtures: page objects injected into tests"
summary: "test.extend turns every page object and a fresh shopper into a test argument. Factories for pages that need a slug, and customerTest for signed-in specs."
---

Without fixtures, every test starts with boilerplate: `const bag = new BagPage(page); const checkout = new CheckoutPage(page); ...`. The kit moves that into one file.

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

Now a test just names what it needs:

```ts
// tests/storefront/checkout.spec.ts
test('places a COD order as a guest', async ({ checkout, orderConfirmation, shopper }) => {
```

## How a fixture works

- A fixture is a function `async ({ otherFixtures }, use) => { ...setup; await use(value); ...teardown }`.
- Fixtures are **lazy**: if a test doesn't ask for `adminProducts`, that object is never created.
- Each test gets its own instances, bound to that test's own `page`.
- Fixtures can depend on each other: these all depend on Playwright's built-in `page`.
- `shopper` depends on nothing, so it uses `{}` (with an ESLint comment, because an empty pattern is normally flagged).

## Factory fixtures

`productPage` and `categoryPage` need a slug, which only the test knows. So the fixture gives a **function** instead of an object:

```ts
// tests/storefront/bag.spec.ts
const product = await productPage(slug).goto();
```

## A second test object: customerTest

```ts
// src/fixtures/index.ts
export const customerTest = test.extend({
  // eslint-disable-next-line no-empty-pattern
  storageState: async ({}, use) => use(authFile.customer),
});
```

`storageState` is a built-in Playwright option exposed as a fixture. Overriding it means every test using `customerTest` starts with the customer's saved cookies. Storefront tests are **guests by default**; a spec opts in:

```ts
// tests/storefront/auth.spec.ts
customerTest('lands on the account page without logging in', async ({ account }) => {
  await account.goto();
  await expect(account.ordersHeading).toBeVisible();
});
```

## One import for specs

```ts
// src/fixtures/index.ts
export { env, expect };
```

Specs import `test`, `customerTest`, `expect` and `env` from `@fixtures`, never from `@playwright/test`. Otherwise they would get the plain `test` without the page objects.
