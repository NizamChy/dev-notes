---
title: "Admin panel flow: login and CRUD"
summary: "Logging in with credentials from .env, reusing the login with storageState, and a create-order test that ends in the order list."
---

> An admin panel is where staff create, read, update and delete (CRUD) data: products, orders, customers. Bugs here do not show to customers straight away, but they break the business behind the shop.

## Login with credentials from .env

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

- Credentials never appear in code or in Git; only the **variable names** do
- `waitForURL('**/dashboard')` waits for the redirect after login; the heading check proves the page actually rendered

## Create an order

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

**Why "filter in-stock rows":** product lists change. A test that clicks "the first product" breaks the day that product sells out. Filtering by a property ("In stock") keeps the test meaningful.

**Why check the list at the end:** a success toast only proves the UI said so. Finding the new row in the order list proves the data was saved.

## Reuse the login: storageState

Logging in through the UI in every test is slow. Log in once, save cookies/localStorage, reuse:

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

Add `playwright/.auth` to `.gitignore`; that file is a live session.

## The rest of CRUD

| Operation | Test idea | Prove it with |
| --- | --- | --- |
| Create | add a product with a unique name | it appears in the list / search |
| Read | open the product detail | fields match what was saved |
| Update | change the price | the new price shows in admin **and** on the storefront |
| Delete | delete the test product | gone from the list; storefront shows 404 or hides it |

Also test **permissions**: a staff role without "delete" should not see the delete button, and the API should refuse it even if called directly.

## Clean up after yourself

Tests that create orders on a shared staging site leave data behind. Options:

- Give test data a clear prefix ("Automation Customer") so it can be filtered and deleted
- Delete what you created in `test.afterEach` / `afterAll` (via UI or API)
- Run against a staging database that is reset regularly
