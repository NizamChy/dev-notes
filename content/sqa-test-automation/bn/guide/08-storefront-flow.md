---
title: "Storefront flow: cart → checkout → place order"
summary: "E-commerce storefront এর জন্য একটা end-to-end Playwright test, numbered section দিয়ে step by step লেখা, আর প্রতিটা assertion কী প্রমাণ করে।"
---

> Shop এ সবচেয়ে দামি UI test হলো টাকার path: customer product খোঁজে, cart এ add করে, checkout করে আর order দেয়। এটা ভাঙলে business sale হারায়।

## আগে ছোট ছোট spec এ ভাগ করো

| Spec | Check করে |
| --- | --- |
| `homepage.spec.js` | homepage load হয়, featured product দেখা যায় |
| `cart.spec.js` | product add করা যায়; cart এ দেখায় |
| `checkout.spec.js` | cart → checkout page খোলে, form field দেখা যায় |
| `place-order.spec.js` | পুরো flow order confirmation এ শেষ হয় |
| `five-orders.spec.js` | একই flow loop এ, যাতে শুধু বার বার করলে দেখা দেয় এমন সমস্যা ধরা পড়ে |

ছোট spec পরিষ্কার কারণ সহ fail করে। লম্বাটা পুরো path প্রমাণ করে।

## পুরো flow

```js
// tests/place-order.spec.js
const { test, expect } = require('@playwright/test');

test.setTimeout(90_000);

test('guest adds 3 products and places an order', async ({ page }) => {
  // ==========================================
  // 1. OPEN HOMEPAGE
  // ==========================================
  await page.goto('/');
  const featured = page.getByRole('heading', { name: 'Featured Products' });
  await expect(featured).toBeVisible();

  // ==========================================
  // 2. ADD PRODUCTS TO CART
  // ==========================================
  const addButtons = page.getByRole('button', { name: /add to cart/i });
  const cartCount = page.getByTestId('cart-count');

  for (let i = 0; i < 3; i++) {
    await addButtons.nth(i).click();
    await expect(cartCount).toHaveText(String(i + 1));   // wait for the real update
  }

  // ==========================================
  // 3. CART → CHECKOUT
  // ==========================================
  await page.goto('/cart');
  await expect(page).toHaveURL(/\/cart/);
  await page.getByRole('link', { name: /proceed to checkout/i }).click();
  await expect(page).toHaveURL(/\/checkout/);

  // ==========================================
  // 4. FILL CUSTOMER DETAILS (unique test data)
  // ==========================================
  const id = Date.now().toString().slice(-6);
  const customer = {
    name: `Test Customer ${id}`,
    phone: `0170${id}00`.slice(0, 11),
    address: `Test Address ${id}`,
  };
  console.log('Customer:', customer);

  await page.getByLabel('Full name').fill(customer.name);
  await page.getByLabel('Phone').fill(customer.phone);
  await page.getByLabel('Address').fill(customer.address);

  await expect(page.getByLabel('Full name')).toHaveValue(customer.name);

  // ==========================================
  // 5. PLACE ORDER
  // ==========================================
  const placeOrder = page.getByRole('button', { name: /place order/i });
  await expect(placeOrder).toBeEnabled();
  await placeOrder.click();

  // ==========================================
  // 6. VERIFY CONFIRMATION
  // ==========================================
  await expect(page).toHaveURL(/order-success|thank-you/);
  await expect(page.getByText(/order (has been )?placed/i)).toBeVisible();
});
```

## কেন এভাবে লেখা

- **Numbered banner comment** – test টা manual test case এর মতো পড়া যায়; step 5 fail করলে যে কেউ step 5 খুঁজে পায়
- **Generate করা data `console.log`** – admin panel এ order ভুল দেখালে ওই exact name/phone দিয়ে search করা যায়
- **প্রতিটা run এ unique data** (`Date.now()`) – আবার চালালে আগের order বা "phone already used" rule এর সাথে ধাক্কা লাগে না
- **প্রতিটা step এর পর assert** (`toHaveURL`, `toHaveText`) – যে step ভেঙেছে ওখানেই test fail করে, তিন step পরে confusing error দিয়ে না
- **Click এর আগে `toBeEnabled()`** – প্রমাণ করে form validation data accept করেছে
- **Fixed sleep না, cart count check** – assertion count update না হওয়া পর্যন্ত retry করে, তাই site fast হলে test fast, slow হলে ধৈর্যশীল

## Loop version: পাঁচটা order

```js
for (let n = 1; n <= 5; n++) {
  await test.step(`order ${n}`, async () => {
    // same steps as above, fresh customer data each time
  });
}
```

`test.step` প্রতিটা order কে HTML report আর trace এ একটা collapsible block বানায়।

## যে negative case যোগ করা উচিত

- খালি phone দিয়ে place order → error দেখায়, URL এখনো `/checkout`
- Invalid phone (`12345`) → error
- Cart থেকে সব item remove → checkout button hidden বা disabled
- "Place order" এ double-click → শুধু একটা order তৈরি হয় (admin panel এ বা API দিয়ে check করো)
