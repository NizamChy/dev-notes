---
title: "Storefront flow: cart → checkout → place order"
summary: "E-commerce storefront er jonno ekta end-to-end Playwright test, numbered section diye step by step lekha, ar protita assertion ki proman kore."
---

> Shop e shobcheye dami UI test holo takar path: customer product khuje, cart e add kore, checkout kore ar order dey. Eta bhangle business sale haray.

## Age chhoto chhoto spec e bhag koro

| Spec | Check kore |
| --- | --- |
| `homepage.spec.js` | homepage load hoy, featured product dekha jay |
| `cart.spec.js` | product add kora jay; cart e dekhay |
| `checkout.spec.js` | cart → checkout page khule, form field dekha jay |
| `place-order.spec.js` | puro flow order confirmation e shesh hoy |
| `five-orders.spec.js` | eki flow loop e, jate shudhu bar bar korle dekha dey emon shomoshya dhora pore |

Chhoto spec porishkar karon shoho fail kore. Lomba ta puro path proman kore.

## Puro flow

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

## Keno ebhabe lekha

- **Numbered banner comment** – test ta manual test case er moto pora jay; step 5 fail korle je keu step 5 khuje pay
- **Generate kora data `console.log`** – admin panel e order bhul dekhale oi exact name/phone diye search kora jay
- **Protita run e unique data** (`Date.now()`) – abar chalale ager order ba "phone already used" rule er shathe dhakka lage na
- **Protita step er por assert** (`toHaveURL`, `toHaveText`) – je step bhenge oikhanei test fail kore, tin step pore confusing error diye na
- **Click er age `toBeEnabled()`** – proman kore form validation data accept koreche
- **Fixed sleep na, cart count check** – assertion count update na hoya porjonto retry kore, tai site fast hole test fast, slow hole dhoirjoshil

## Loop version: panch ta order

```js
for (let n = 1; n <= 5; n++) {
  await test.step(`order ${n}`, async () => {
    // same steps as above, fresh customer data each time
  });
}
```

`test.step` protita order ke HTML report ar trace e ekta collapsible block banay.

## Je negative case jog kora uchit

- Khali phone diye place order → error dekhay, URL ekhono `/checkout`
- Invalid phone (`12345`) → error
- Cart theke shob item remove → checkout button hidden ba disabled
- "Place order" e double-click → shudhu ekta order toiri hoy (admin panel e ba API diye check koro)
