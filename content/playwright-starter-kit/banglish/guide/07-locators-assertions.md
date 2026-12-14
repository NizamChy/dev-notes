---
title: "Locator ar web-first assertion"
summary: "Age getByRole ar getByLabel, jotil jaygay filter, ar sleep er bodole nije nije wait kora expect()."
---

## Locator er priority

Kit element khuje oivabe, jevabe ekjon user (ba screen reader) khuje:

```ts
// src/pages/store/CheckoutPage.ts
this.fullName = page.getByLabel('Full name');
this.phone = page.getByLabel('Mobile number');
this.cashOnDelivery = page.getByRole('radio', { name: /Cash on Delivery/ });
this.placeOrderButton = page.getByRole('button', { name: /^Place order/ });
```

1. `getByRole(role, { name })`: button, link, heading, dialog, table, row.
2. `getByLabel()`: form field.
3. `getByText()`: shadharon text.
4. `getByTestId()` shudhu jokhon element er kono accessible name nei. Config e `testIdAttribute: 'data-testid'`.
5. CSS class selector na. Class styling er shathe bodlay; role ar label bodlay shudhu jokhon UI ashole bodlay.

Bonus: `getByRole` jodi button khuje na pay, tahole oi button e shombhoboto accessibility problem o ache.

## Bastob jhamela shamlano

**Eki element er duita copy** (mobile ar desktop header):

```ts
// src/components/StoreHeader.ts
// The header renders a mobile and a desktop search button; use whichever is visible.
this.searchButton = page.getByRole('button', { name: 'Search', exact: true }).filter({ visible: true });
```

**Ekta region e scope kora**, Next.js er page-wide route announcer bad dite, jetar o `role="alert"`:

```ts
// src/pages/store/CheckoutPage.ts
this.formError = page.getByRole('main').getByRole('alert');
```

**Child diye filter**:

```ts
// src/pages/store/BagPage.ts
line(title: string): Locator {
  return this.lines.filter({ has: this.page.getByRole('link', { name: title, exact: true }) });
}
```

**Shesh upay XPath**: kichu value er kono role ba label nei ("Colour:" label er pasher selected colour, minus/plus button er majhe bag quantity, field er error text). Kit ekta accessible anchor theke chhoto `xpath=following-sibling::span[1]` lafh dey, keno ta comment e likhe.

## Web-first assertion

```ts
// tests/storefront/bag.spec.ts
await bag.increase(title);
await expect(bag.quantity(title)).toHaveText('2');
await bag.header.expectBagCount(2);
```

`expect(locator).toHaveText()` pass na howa porjonto ba 10 s `expect` timeout shesh na howa porjonto **bar bar try kore**. Click er por `waitForTimeout(2000)` lage na.

Kit e use kora assertion: `toBeVisible`, `toHaveText`, `toContainText`, `toHaveURL`, `toHaveTitle`, `toHaveCount`, `toHaveAttribute` (`aria-pressed`, `aria-selected`, `aria-current`, `aria-invalid`, `href`), `toHaveAccessibleName`, `toBeEnabled`, `toBeDisabled`, `toBeChecked`, `toHaveValue`.

Plain `expect(value)` (locator na) retry **kore na**. Kit eta shudhu oi value te use kore jetar jonno age thekei wait kora hoyeche:

```ts
// tests/storefront/browse.spec.ts
const titles = await category.productTitles();   // waits for the first card inside
expect(titles.length).toBeGreaterThan(0);
```

## ARIA diye state check

Onek assertion chehara na dekhe ARIA state check kore: bachai kora size ba wishlist heart e `aria-pressed="true"`, active nav link e `aria-current="page"`, bhul phone field e `aria-invalid="true"`. Egulo stable, ar UI je accessible tao proman kore.
