---
title: "Custom fixture: page object test e inject"
summary: "test.extend protiti page object ar ekta fresh shopper ke test er argument banay. Slug lage emon page er jonno factory, ar signed-in spec er jonno customerTest."
---

Fixture chara protiti test boilerplate diye shuru hoy: `const bag = new BagPage(page); const checkout = new CheckoutPage(page); ...`. Kit eta ekta file e niye geche.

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

Ekhon test shudhu ja lage tar naam ney:

```ts
// tests/storefront/checkout.spec.ts
test('places a COD order as a guest', async ({ checkout, orderConfirmation, shopper }) => {
```

## Fixture kivabe kaj kore

- Fixture ekta function: `async ({ otherFixtures }, use) => { ...setup; await use(value); ...teardown }`.
- Fixture **lazy**: test `adminProducts` na chaile oi object kokhono banano hoy na.
- Protiti test nijer instance pay, oi test er nijer `page` er shathe bandha.
- Fixture ek ta arek tar upor nirbhor korte pare: egulo shob Playwright er built-in `page` er upor.
- `shopper` kichur upor nirbhor kore na, tai `{}` (ESLint comment shoho, karon khali pattern shadharonoto flag hoy).

## Factory fixture

`productPage` ar `categoryPage` e slug lage, jeta shudhu test jane. Tai fixture object na diye ekta **function** dey:

```ts
// tests/storefront/bag.spec.ts
const product = await productPage(slug).goto();
```

## Arekta test object: customerTest

```ts
// src/fixtures/index.ts
export const customerTest = test.extend({
  // eslint-disable-next-line no-empty-pattern
  storageState: async ({}, use) => use(authFile.customer),
});
```

`storageState` Playwright er built-in option, fixture hishebe pawa jay. Eta override korle `customerTest` use kora protiti test customer er save kora cookie niye shuru hoy. Storefront test **default e guest**; spec nije opt in kore:

```ts
// tests/storefront/auth.spec.ts
customerTest('lands on the account page without logging in', async ({ account }) => {
  await account.goto();
  await expect(account.ordersHeading).toBeVisible();
});
```

## Spec er jonno ekta import

```ts
// src/fixtures/index.ts
export { env, expect };
```

Spec `test`, `customerTest`, `expect` ar `env` `@fixtures` theke import kore, kokhono `@playwright/test` theke na. Na hole page object chara plain `test` peto.
