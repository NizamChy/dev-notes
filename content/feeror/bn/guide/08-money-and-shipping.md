---
title: "Poisha-তে টাকা, আর বাংলাদেশের delivery fee"
summary: "Integer money, Dhaka বনাম বাইরের fee, free delivery-র সীমা, আর ৳ দিয়ে format।"
---

## Integer poisha, কখনো float না

```ts
// packages/db/src/schema/catalog.ts
/** Money columns are integer poisha (৳1 = 100). Never store money as floats. */
```

JavaScript-এ `0.1 + 0.2` হলো `0.30000000000000004`। Float-এ দাম যোগ করলে poisha-র ভগ্নাংশে গোলমাল হয়। Integer রাখলে (৳1,299 = `129900`) প্রতিটা যোগ ঠিক থাকে। Admin form টাকা নেয় আর একবারেই convert করে: `price: Math.round(price.data * 100)`।

দেখানো হয় একটা helper দিয়ে, যেটা non-integer refuse-ও করে:

```ts
// packages/ui/src/money.ts
/** 129900 → "৳1,299" */
export function formatPrice(poisha: Poisha): string {
  if (!Number.isInteger(poisha)) throw new Error(`Money must be integer poisha, got ${poisha}`);
  return bdt.format(poisha / 100);
}
```

## Delivery fee

```ts
// packages/core/src/pricing.ts
export const SHIPPING = {
  insideDhaka: 7000, // ৳70
  outsideDhaka: 13000, // ৳130
  freeInsideDhakaFrom: 250000, // ৳2,500
} as const;

export function shippingFee(subtotal: number, district: string | undefined | null): number {
  if (subtotal <= 0) return 0;
  if (isInsideDhaka(district)) {
    return subtotal >= SHIPPING.freeInsideDhakaFrom ? 0 : SHIPPING.insideDhaka;
  }
  return SHIPPING.outsideDhaka;
}
```

বাংলাদেশের courier-রা এভাবেই charge করে: Dhaka city-তে একটা flat fee, বাইরে বেশি। "Inside Dhaka" মানে **district** Dhaka, পুরো Dhaka division না।

## computeTotals

```ts
// packages/core/src/pricing.ts
const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
const safeDiscount = Math.min(Math.max(0, Math.trunc(discount)), subtotal);
const fee = shippingFee(subtotal - safeDiscount, district);
return {
  subtotal,
  discount: safeDiscount,
  shippingFee: fee,
  total: subtotal - safeDiscount + fee,
};
```

- আগে non-integer বা negative unit price আর 1-এর কম quantity refuse করে।
- Discount 0 আর subtotal-এর মধ্যে আটকানো, তাই total কখনো negative হয় না (Phase 3 coupon-এর জন্য ready)।
- Fee হিসাব হয় discount-এর **পরের** amount-এ।
- এটা pure function, তাই bag page-এর preview আর `placeOrder` দুজনেই একই code ডাকে। যা দেখানো হয়, ঠিক তাই charge হয়।

## Option থেকে variant

```ts
// packages/core/src/pricing.ts
/** Every combination of option values, e.g. sizes × colours. */
export function variantMatrix(
  options: { name: string; values: string[] }[],
): Record<string, string>[] {
  const axes = options.filter((o) => o.values.length > 0);
  if (axes.length === 0) return [{}];
  return axes.reduce<Record<string, string>[]>(
    (combos, axis) =>
      combos.flatMap((combo) => axis.values.map((v) => ({ ...combo, [axis.name]: v }))),
    [{}],
  );
}
```

Admin size `S, M, L` আর colour `Black, Bone` type করে; এটা 6টা combination ফেরত দেয়, আর প্রতিটা নিজের SKU সহ একটা variant row হয়। `variantLabel` `{ Size: "M", Colour: "Black" }`-কে `"M / Black"` বানায়, bag আর invoice-এর জন্য।
