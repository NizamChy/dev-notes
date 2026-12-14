---
title: "Storefront flow: cart → checkout → place order"
summary: "An end-to-end Playwright test for an e-commerce storefront, written step by step with numbered sections, and what each assertion proves."
---

> The most valuable UI test on a shop is the money path: a customer finds products, adds them to the cart, checks out and places an order. If this breaks, the business loses sales.

## Split it into small specs first

| Spec | Checks |
| --- | --- |
| `homepage.spec.js` | homepage loads, featured products visible |
| `cart.spec.js` | a product can be added; the cart shows it |
| `checkout.spec.js` | cart → checkout page opens, form fields visible |
| `place-order.spec.js` | full flow ends with an order confirmation |
| `five-orders.spec.js` | the same flow in a loop, to catch issues that only show on repeat |

Small specs fail with a clear reason. The long one proves the whole path.

## The full flow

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

## Why it is written this way

- **Numbered banner comments** – the test reads like a manual test case; when step 5 fails, anyone can find step 5
- **`console.log` of generated data** – when an order looks wrong in the admin panel, you can search for that exact name/phone
- **Unique data per run** (`Date.now()`) – re-running never collides with an earlier order or a "phone already used" rule
- **Assert after every step** (`toHaveURL`, `toHaveText`) – the test fails at the step that broke, not three steps later with a confusing error
- **`toBeEnabled()` before click** – proves the form validation accepted the data
- **Check the cart count, not a fixed sleep** – the assertion retries until the count updates, so the test is fast when the site is fast and patient when it is slow

## A loop version: five orders

```js
for (let n = 1; n <= 5; n++) {
  await test.step(`order ${n}`, async () => {
    // same steps as above, fresh customer data each time
  });
}
```

`test.step` makes each order a collapsible block in the HTML report and the trace.

## Negative cases worth adding

- Place order with an empty phone → error shown, URL still `/checkout`
- Invalid phone (`12345`) → error
- Remove all items from the cart → checkout button hidden or disabled
- Double-click "Place order" → only one order created (check in the admin panel or via API)
