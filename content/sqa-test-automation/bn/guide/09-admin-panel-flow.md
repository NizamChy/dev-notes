---
title: "Admin panel flow: login আর CRUD"
summary: ".env এর credential দিয়ে login, storageState দিয়ে login reuse, আর একটা create-order test যা order list এ গিয়ে শেষ হয়।"
---

> Admin panel এ staff data create, read, update আর delete (CRUD) করে: product, order, customer। এখানের bug customer সাথে সাথে দেখে না, কিন্তু shop এর পেছনের business ভেঙে দেয়।

## .env এর credential দিয়ে login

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

- Credential কখনো code এ বা Git এ আসে না; শুধু **variable এর নাম** আসে
- `waitForURL('**/dashboard')` login এর পর redirect এর জন্য wait করে; heading check প্রমাণ করে page আসলেই render হয়েছে

## একটা order create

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

**"In-stock row filter" কেন:** product list বদলায়। যে test "প্রথম product" এ click করে, ওই product sold out হওয়ার দিন সেটা ভাঙে। একটা property ("In stock") দিয়ে filter করলে test এর মানে ঠিক থাকে।

**শেষে list check কেন:** success toast শুধু প্রমাণ করে UI বলছে। Order list এ নতুন row পাওয়া প্রমাণ করে data save হয়েছে।

## Login reuse: storageState

প্রতিটা test এ UI দিয়ে login slow। একবার login করো, cookies/localStorage save করো, reuse করো:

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

`playwright/.auth` `.gitignore` এ দাও; ওই file টা একটা live session।

## CRUD এর বাকি অংশ

| Operation | Test idea | কীভাবে প্রমাণ |
| --- | --- | --- |
| Create | unique name দিয়ে product add | list / search এ দেখা যায় |
| Read | product detail খোলো | field গুলো save করা data এর সাথে মেলে |
| Update | price বদলাও | নতুন price admin **এবং** storefront দুই জায়গায় দেখায় |
| Delete | test product delete | list থেকে নেই; storefront 404 দেখায় বা লুকায় |

**Permission** ও test করো: "delete" ছাড়া staff role delete button দেখবে না, আর API direct call করলেও refuse করবে।

## নিজের জিনিস নিজে পরিষ্কার করো

Shared staging site এ order বানানো test data ফেলে রাখে। উপায়:

- Test data তে পরিষ্কার prefix দাও ("Automation Customer") যাতে filter আর delete করা যায়
- যা বানালে তা `test.afterEach` / `afterAll` এ delete করো (UI বা API দিয়ে)
- এমন staging database এ চালাও যা নিয়মিত reset হয়
