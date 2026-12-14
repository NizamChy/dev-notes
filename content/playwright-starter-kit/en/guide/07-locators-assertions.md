---
title: "Locators and web-first assertions"
summary: "getByRole and getByLabel first, filters for tricky cases, and expect() that waits by itself instead of sleeps."
---

## Locator priority

The kit locates elements the way a user (or a screen reader) finds them:

```ts
// src/pages/store/CheckoutPage.ts
this.fullName = page.getByLabel('Full name');
this.phone = page.getByLabel('Mobile number');
this.cashOnDelivery = page.getByRole('radio', { name: /Cash on Delivery/ });
this.placeOrderButton = page.getByRole('button', { name: /^Place order/ });
```

1. `getByRole(role, { name })`: buttons, links, headings, dialogs, tables, rows.
2. `getByLabel()`: form fields.
3. `getByText()`: plain text.
4. `getByTestId()` only when an element has no accessible name. The config sets `testIdAttribute: 'data-testid'`.
5. No CSS class selectors. Classes change with styling; roles and labels change only when the UI really changes.

Bonus: if `getByRole` can't find a button, the button probably has an accessibility problem too.

## Handling real-world mess

**Two copies of an element** (mobile and desktop header):

```ts
// src/components/StoreHeader.ts
// The header renders a mobile and a desktop search button; use whichever is visible.
this.searchButton = page.getByRole('button', { name: 'Search', exact: true }).filter({ visible: true });
```

**Scoping to a region**, to skip Next.js's page-wide route announcer, which also has `role="alert"`:

```ts
// src/pages/store/CheckoutPage.ts
this.formError = page.getByRole('main').getByRole('alert');
```

**Filtering by a child**:

```ts
// src/pages/store/BagPage.ts
line(title: string): Locator {
  return this.lines.filter({ has: this.page.getByRole('link', { name: title, exact: true }) });
}
```

**XPath as a last resort**: a few values have no role or label (the selected colour next to a "Colour:" label, a bag quantity between minus/plus buttons, a field's error text). The kit uses short `xpath=following-sibling::span[1]` hops from an accessible anchor, with a comment explaining why.

## Web-first assertions

```ts
// tests/storefront/bag.spec.ts
await bag.increase(title);
await expect(bag.quantity(title)).toHaveText('2');
await bag.header.expectBagCount(2);
```

`expect(locator).toHaveText()` **retries** until it passes or the 10 s `expect` timeout runs out. No `waitForTimeout(2000)` is needed after a click.

Assertions used in the kit: `toBeVisible`, `toHaveText`, `toContainText`, `toHaveURL`, `toHaveTitle`, `toHaveCount`, `toHaveAttribute` (`aria-pressed`, `aria-selected`, `aria-current`, `aria-invalid`, `href`), `toHaveAccessibleName`, `toBeEnabled`, `toBeDisabled`, `toBeChecked`, `toHaveValue`.

A plain `expect(value)` (not a locator) does **not** retry. The kit uses it only on values it has already waited for:

```ts
// tests/storefront/browse.spec.ts
const titles = await category.productTitles();   // waits for the first card inside
expect(titles.length).toBeGreaterThan(0);
```

## Checking state through ARIA

Many assertions check ARIA state instead of looks: `aria-pressed="true"` for a chosen size or wishlist heart, `aria-current="page"` for the active nav link, `aria-invalid="true"` for a bad phone field. These are stable and also prove the UI is accessible.
