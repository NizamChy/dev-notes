---
title: "Locator আর web-first assertion"
summary: "আগে getByRole আর getByLabel, জটিল জায়গায় filter, আর sleep এর বদলে নিজে নিজে wait করা expect()।"
---

## Locator এর priority

Kit element খোঁজে সেভাবে, যেভাবে একজন user (বা screen reader) খোঁজে:

```ts
// src/pages/store/CheckoutPage.ts
this.fullName = page.getByLabel('Full name');
this.phone = page.getByLabel('Mobile number');
this.cashOnDelivery = page.getByRole('radio', { name: /Cash on Delivery/ });
this.placeOrderButton = page.getByRole('button', { name: /^Place order/ });
```

1. `getByRole(role, { name })`: button, link, heading, dialog, table, row।
2. `getByLabel()`: form field।
3. `getByText()`: সাধারণ text।
4. `getByTestId()` শুধু যখন element এর কোনো accessible name নেই। Config এ `testIdAttribute: 'data-testid'`।
5. CSS class selector না। Class styling এর সাথে বদলায়; role আর label বদলায় শুধু যখন UI আসলেই বদলায়।

Bonus: `getByRole` যদি button খুঁজে না পায়, তাহলে ওই button এ সম্ভবত accessibility problem ও আছে।

## বাস্তব ঝামেলা সামলানো

**একই element এর দুইটা copy** (mobile আর desktop header):

```ts
// src/components/StoreHeader.ts
// The header renders a mobile and a desktop search button; use whichever is visible.
this.searchButton = page.getByRole('button', { name: 'Search', exact: true }).filter({ visible: true });
```

**একটা region এ scope করা**, Next.js এর page-wide route announcer বাদ দিতে, যেটারও `role="alert"`:

```ts
// src/pages/store/CheckoutPage.ts
this.formError = page.getByRole('main').getByRole('alert');
```

**Child দিয়ে filter**:

```ts
// src/pages/store/BagPage.ts
line(title: string): Locator {
  return this.lines.filter({ has: this.page.getByRole('link', { name: title, exact: true }) });
}
```

**শেষ উপায় XPath**: কিছু value এর কোনো role বা label নেই ("Colour:" label এর পাশের selected colour, minus/plus button এর মাঝে bag quantity, field এর error text)। Kit একটা accessible anchor থেকে ছোট `xpath=following-sibling::span[1]` লাফ দেয়, কেন সেটা comment এ লিখে।

## Web-first assertion

```ts
// tests/storefront/bag.spec.ts
await bag.increase(title);
await expect(bag.quantity(title)).toHaveText('2');
await bag.header.expectBagCount(2);
```

`expect(locator).toHaveText()` pass না হওয়া পর্যন্ত বা 10 s `expect` timeout শেষ না হওয়া পর্যন্ত **বারবার চেষ্টা করে**। Click এর পর `waitForTimeout(2000)` লাগে না।

Kit এ use করা assertion: `toBeVisible`, `toHaveText`, `toContainText`, `toHaveURL`, `toHaveTitle`, `toHaveCount`, `toHaveAttribute` (`aria-pressed`, `aria-selected`, `aria-current`, `aria-invalid`, `href`), `toHaveAccessibleName`, `toBeEnabled`, `toBeDisabled`, `toBeChecked`, `toHaveValue`।

Plain `expect(value)` (locator না) retry **করে না**। Kit এটা শুধু সেই value তে use করে যার জন্য আগেই wait করা হয়েছে:

```ts
// tests/storefront/browse.spec.ts
const titles = await category.productTitles();   // waits for the first card inside
expect(titles.length).toBeGreaterThan(0);
```

## ARIA দিয়ে state check

অনেক assertion চেহারা না দেখে ARIA state check করে: বেছে নেওয়া size বা wishlist heart এ `aria-pressed="true"`, active nav link এ `aria-current="page"`, ভুল phone field এ `aria-invalid="true"`। এগুলো stable, আর UI যে accessible সেটাও প্রমাণ করে।
