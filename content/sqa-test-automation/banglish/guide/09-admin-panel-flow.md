---
title: "Admin panel flow: login ar CRUD"
summary: ".env er credential diye login, storageState diye login reuse, ar ekta create-order test ja order list e giye shesh hoy."
---

> Admin panel e staff data create, read, update ar delete (CRUD) kore: product, order, customer. Ekhaner bug customer shathe shathe dekhe na, kintu shop er pechoner business bhenge dey.

## .env er credential diye login

```js
// tests/admin-create-order.spec.js
import { test, expect } from '@playwright/test';
import 'dotenv/config';

const ADMIN_URL = process.env.ADMIN_URL;   // e.g. https://admin.example.com

test.describe('Admin panel - create order', () => {
  test('create an order and see it in the order list', async ({ page }) => {
    test.setTimeout(120_000);

    // ==========================================
    // 1. LOGIN
    // ==========================================
    await page.goto(`${ADMIN_URL}/login`);
    await page.getByLabel('Email').fill(process.env.ADMIN_EMAIL);
    await page.getByLabel('Password').fill(process.env.ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await page.waitForURL('**/dashboard');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    // ...
  });
});
```

- Credential kokhono code e ba Git e ashe na; shudhu **variable er nam** ashe
- `waitForURL('**/dashboard')` login er por redirect er jonno wait kore; heading check proman kore page asolei render hoyeche

## Ekta order create

```js
    // ==========================================
    // 2. OPEN CREATE ORDER
    // ==========================================
    await page.goto(`${ADMIN_URL}/orders/new`);
    const phoneInput = page.getByTestId('customer-phone');
    await expect(phoneInput).toBeVisible({ timeout: 30_000 });

    // ==========================================
    // 3. CUSTOMER DATA (unique per run)
    // ==========================================
    const stamp = Date.now();
    const customer = {
      phone: `017${String(stamp).slice(-8)}`,
      name: `Automation Customer ${stamp % 10_000}`,
      address: `Automation Test Address ${stamp % 10_000}`,
    };
    await phoneInput.fill(customer.phone);
    await page.getByTestId('customer-name').fill(customer.name);
    await page.getByTestId('customer-address').fill(customer.address);

    // ==========================================
    // 4. ADD 2 IN-STOCK PRODUCTS
    // ==========================================
    const inStockRows = page.getByRole('row').filter({ hasText: 'In stock' });
    for (let i = 0; i < 2; i++) {
      await inStockRows.nth(i).getByRole('button', { name: 'Add' }).click();
    }
    await expect(page.getByTestId('order-items').getByRole('row')).toHaveCount(2);

    // ==========================================
    // 5. SAVE AND VERIFY
    // ==========================================
    await page.getByRole('button', { name: 'Create order' }).click();
    await expect(page.getByText('Order created')).toBeVisible();

    await page.goto(`${ADMIN_URL}/orders`);
    await expect(page.getByRole('row', { name: new RegExp(customer.phone) })).toBeVisible();
```

**"In-stock row filter" keno:** product list bodlay. Je test "prothom product" e click kore, oi product sold out hoyar din ta bhange. Ekta property ("In stock") diye filter korle test er mane thik thake.

**Sheshe list check keno:** success toast shudhu proman kore UI bolche. Order list e notun row paoa proman kore data save hoyeche.

## Login reuse: storageState

Protita test e UI diye login slow. Ekbar login koro, cookies/localStorage save koro, reuse koro:

```js
// tests/auth.setup.js
import { test as setup, expect } from '@playwright/test';
import 'dotenv/config';

setup('admin login', async ({ page }) => {
  await page.goto(`${process.env.ADMIN_URL}/login`);
  await page.getByLabel('Email').fill(process.env.ADMIN_EMAIL);
  await page.getByLabel('Password').fill(process.env.ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/dashboard');
  await page.context().storageState({ path: 'playwright/.auth/admin.json' });
});
```

```js
// playwright.config.js (projects)
{ name: 'setup', testMatch: /auth\.setup\.js/ },
{
  name: 'admin',
  dependencies: ['setup'],
  use: { storageState: 'playwright/.auth/admin.json' },
},
```

`playwright/.auth` `.gitignore` e dao; oi file ta ekta live session.

## CRUD er baki ongsho

| Operation | Test idea | Kivabe proman |
| --- | --- | --- |
| Create | unique name diye product add | list / search e dekha jay |
| Read | product detail kholo | field gulo save kora data er shathe mile |
| Update | price bodlao | notun price admin **ebong** storefront duijaygay dekhay |
| Delete | test product delete | list theke nai; storefront 404 dekhay ba lukay |

**Permission** o test koro: "delete" chhara staff role delete button dekhbe na, ar API direct call korleo refuse korbe.

## Nijer jinish nije porishkar koro

Shared staging site e order banano test data fele rakhe. Upay:

- Test data te porishkar prefix dao ("Automation Customer") jate filter ar delete kora jay
- Ja banale ta `test.afterEach` / `afterAll` e delete koro (UI ba API diye)
- Emon staging database e chalao ja niyomito reset hoy
