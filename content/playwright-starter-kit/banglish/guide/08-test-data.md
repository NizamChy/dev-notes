---
title: "Test data: catalog file, builder, ar shared demo"
summary: "Jana slug ek file e, unique tag shoho buildShopper(), PLACE_ORDERS, ar stock furiye gele server response ke bishshash."
---

## Jana data ek file e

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

Spec kokhono slug ba title hard-code kore na. Onno shop e kit lagate hole ek ta file edit korlei hoy. Protiti product er **ekta e kaj**, tai checkout test stock khoroch korleo bag test bhange na.

## Fresh data er builder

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

- **Default e valid**, tai happy-path test e kono setup lage na.
- **Shudhu dorkari ta override**: validation test `buildShopper({ phone: '12345' })` use kore, uddeshho ta pore e bojha jay.
- Protiti call e **unique tag**, tai parallel test kokhono dhakka khay na, ar admin e test order khuje (ar mucche) fela shohoj.
- `bdMobile()` valid Bangladeshi mobile banay: `01` + 3-9 er ekta digit + 8 digit.
- `shopper` fixture je test chay take ekta fresh shopper dey.

## Shop ke order diye bhore na fela

```ts
// tests/storefront/checkout.spec.ts
test.skip(!env.placeOrders, 'PLACE_ORDERS=false: stopping before a real order is created.');
await checkout.placeOrder();
```

Test puro form fill ar check kore, `PLACE_ORDERS` false hole shudhu shesh click ta skip kore. CI te eta **default e off**; hate chalano `workflow_dispatch` run e on korar checkbox ache.

## Shared demo, cached page

Demo ta shared, tai onno run order dile stock kome, ar product page cache hote pare. Je size *dekhte* stock e ache, sheta hoyto already sold out. Tai checkout setup page ke bishshash kore na:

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

- `waitForResponse` click er **age** banano, tai response miss hoy na.
- Server er add-to-bag response i shotto: "Added to your bag." notice ashle shesh; na ashle porer size try.

## API testing niye

Kit e **alada API test layer nei**: kono spec Playwright er `request` fixture use kore na. Network er kaj shudhu upore er `waitForResponse`. Interview e jiggesh korle shotti ta bolo; API test (ba API diye setup data) jog kora holo porer step, kit already kore emon na.
