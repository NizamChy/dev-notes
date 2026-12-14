---
title: "Checkout: a server action that re-prices everything"
summary: "The form sends slug, weight and quantity. placeOrder validates the customer, normalises the phone and rebuilds every price from the catalog."
---

## The form

```tsx
// src/app/(shop)/checkout/checkout-form.tsx
const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, {});
...
<input type="hidden" name="items" value={JSON.stringify(lines.map(({ slug, label, qty }) => ({ slug, label, qty })))} />
<input type="hidden" name="zone" value={zoneId} />
```

- `useActionState` wires a server action to a form: `state` holds the returned error, `pending` disables the button.
- Cart lines travel as JSON in a hidden input. Only `slug, label, qty`, never a price.
- The zone is a hidden input on purpose: after a failed submit React resets the form, and a radio would fall back to its default instead of the zone on screen.

## Validation

```ts
// src/app/(shop)/checkout/actions.ts
const name = String(form.get("name") ?? "").trim();
const phone = normalisePhone(String(form.get("phone") ?? ""));
...
if (name.length < 2) return fail("আপনার নাম লিখুন।");
if (!BD_PHONE.test(phone)) return fail("সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন 017XXXXXXXX)।");
if (address.length < 8) return fail("পূর্ণ ঠিকানা লিখুন।");
if (!zone) return fail("ডেলিভারি এলাকা নির্বাচন করুন।");
```

`fail()` returns the error **and** the typed values, so the form refills and the customer doesn't retype the address.

## Phone numbers, Bangladesh style

```ts
// src/lib/orders.ts
export function normalisePhone(raw: string) {
  const ascii = raw.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  return ascii.replace(/[\s-]/g, "").replace(/^\+?88/, "");
}
export const BD_PHONE = /^01[3-9]\d{8}$/;
```

People type `+880 17...`, `01711-...` or Bangla digits `০১৭...`. All become `01XXXXXXXXX`. One stored format also makes order tracking by phone reliable.

## Re-pricing on the server

```ts
// src/app/(shop)/checkout/actions.ts
// Re-price every line on the server; never trust prices sent by the browser.
const catalog = await getProducts();
const lines = items.flatMap((i) => {
  const product = catalog.find((p) => p.slug === i.slug);
  const variant = product?.variants.find((v) => v.label === i.label);
  const qty = Math.floor(Number(i.qty));
  if (!product || !variant || !isInStock(product) || !variantAvailable(variant) || !(qty > 0 && qty <= 50)) return [];
  if (isCounted(variant)) {
    counted = true;
    if (qty > variant.stock) short ||= `${product.nameBn} (${variant.label}) মাত্র ${toBn(variant.stock)}টি স্টকে আছে। ...`;
  }
  return [{ slug: product.slug, name: product.nameBn, label: variant.label, qty, price: effectivePrice(variant) }];
});
...
const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
const total = subtotal + zone.charge;
```

- Prices come from `getProducts()`, never from the form. Editing the hidden input in DevTools changes nothing.
- `Math.floor(Number(i.qty))` + `qty > 0 && qty <= 50` blocks `-3`, `1.5` and `"abc"`.
- The delivery charge comes from `getZone(id)` in `src/lib/site.ts` (inside Dhaka ৳60, sub Dhaka ৳70, outside Dhaka ৳100), also never from the browser.
- This stock check is a friendly early message. The real, race-safe check is in the database (next section).

## After saving

```ts
redirect(`/order-success?order=${orderNo}&total=${total}`);
```

Before redirecting, `notifyTelegram()` sends the order to a Telegram chat if `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are set; otherwise it just logs. A failed Telegram call is caught and never fails the order.
