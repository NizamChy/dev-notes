---
title: "Checkout: সব দাম আবার হিসাব করা server action"
summary: "Form পাঠায় slug, weight আর qty। placeOrder customer validate করে, phone normalise করে, আর catalog থেকে প্রতিটা দাম আবার বানায়।"
---

## Form

```tsx
// src/app/(shop)/checkout/checkout-form.tsx
const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, {});
...
<input type="hidden" name="items" value={JSON.stringify(lines.map(({ slug, label, qty }) => ({ slug, label, qty })))} />
<input type="hidden" name="zone" value={zoneId} />
```

- `useActionState` server action-কে form-এর সাথে জোড়ে: `state`-এ return করা error, `pending` button disable করে।
- Cart line hidden input-এ JSON হয়ে যায়। শুধু `slug, label, qty`, দাম কখনো না।
- Zone ইচ্ছাকৃত hidden input: fail করা submit-এর পরে form reset হলে radio নিজের default-এ ফিরে যেত, screen-এ যে zone দেখাচ্ছে তা না।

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

`fail()` error **আর** type করা value দুটোই ফেরত দেয়, তাই form আবার ভরে যায়, customer-কে address আবার লিখতে হয় না।

## বাংলাদেশের phone number

```ts
// src/lib/orders.ts
export function normalisePhone(raw: string) {
  const ascii = raw.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  return ascii.replace(/[\s-]/g, "").replace(/^\+?88/, "");
}
export const BD_PHONE = /^01[3-9]\d{8}$/;
```

মানুষ লেখে `+880 17...`, `01711-...` বা বাংলা digit `০১৭...`। সব হয়ে যায় `01XXXXXXXXX`। এক format-এ store করলে phone দিয়ে order track-ও ঠিকমতো কাজ করে।

## Server-এ আবার দাম হিসাব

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

- দাম আসে `getProducts()` থেকে, form থেকে না। DevTools-এ hidden input edit করলে কিছু বদলায় না।
- `Math.floor(Number(i.qty))` + `qty > 0 && qty <= 50` `-3`, `1.5` আর `"abc"` আটকায়।
- Delivery charge আসে `src/lib/site.ts`-এর `getZone(id)` থেকে (ঢাকার ভিতরে ৳60, সাব ঢাকা ৳70, ঢাকার বাইরে ৳100), এটাও browser থেকে না।
- এই stock check একটা আগাম ভদ্র message। আসল, race-safe check database-এ (পরের section)।

## Save-এর পরে

```ts
redirect(`/order-success?order=${orderNo}&total=${total}`);
```

Redirect-এর আগে `notifyTelegram()` order-টা Telegram chat-এ পাঠায়, যদি `TELEGRAM_BOT_TOKEN` আর `TELEGRAM_CHAT_ID` set থাকে; না থাকলে শুধু log। Telegram fail করলে catch হয়, order কখনো fail হয় না।
