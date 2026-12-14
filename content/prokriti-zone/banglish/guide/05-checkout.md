---
title: "Checkout: shob dam abar hishab kora server action"
summary: "Form pathay slug, weight ar qty. placeOrder customer validate kore, phone normalise kore, ar catalog theke protita dam abar banay."
---

## Form

```tsx
// src/app/(shop)/checkout/checkout-form.tsx
const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, {});
...
<input type="hidden" name="items" value={JSON.stringify(lines.map(({ slug, label, qty }) => ({ slug, label, qty })))} />
<input type="hidden" name="zone" value={zoneId} />
```

- `useActionState` server action ke form er sathe jore: `state` e return kora error, `pending` button disable kore.
- Cart line hidden input e JSON hoye jay. Shudhu `slug, label, qty`, dam kokhono na.
- Zone ichchhakrito hidden input: fail kora submit er pore form reset hole radio nijer default e fire jeto, screen e je zone dekhache ta na.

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

`fail()` error **ar** type kora value duitai ferot dey, tai form abar bhore jay, customer ke address abar likhte hoy na.

## Bangladesh er phone number

```ts
// src/lib/orders.ts
export function normalisePhone(raw: string) {
  const ascii = raw.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  return ascii.replace(/[\s-]/g, "").replace(/^\+?88/, "");
}
export const BD_PHONE = /^01[3-9]\d{8}$/;
```

Manush lekhe `+880 17...`, `01711-...` ba Bangla digit `০১৭...`. Shob hoye jay `01XXXXXXXXX`. Ek format e store korle phone diye order track o thik moto kaj kore.

## Server e abar dam hishab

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

- Dam ashe `getProducts()` theke, form theke na. DevTools e hidden input edit korle kichu bodlay na.
- `Math.floor(Number(i.qty))` + `qty > 0 && qty <= 50` `-3`, `1.5` ar `"abc"` atkay.
- Delivery charge ashe `src/lib/site.ts` er `getZone(id)` theke (Dhakar bhitore ৳60, sub Dhaka ৳70, Dhakar baire ৳100), eta o browser theke na.
- Ei stock check ta ekta agam bhodro message. Ashol, race-safe check database e (porer section).

## Save er pore

```ts
redirect(`/order-success?order=${orderNo}&total=${total}`);
```

Redirect er age `notifyTelegram()` order ta Telegram chat e pathay, jodi `TELEGRAM_BOT_TOKEN` ar `TELEGRAM_CHAT_ID` set thake; na thakle shudhu log. Telegram fail korle catch hoy, order kokhono fail hoy na.
