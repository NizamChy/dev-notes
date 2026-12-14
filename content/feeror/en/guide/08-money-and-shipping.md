---
title: "Money in poisha, and Bangladesh delivery fees"
summary: "Integer money, Dhaka vs outside fees, free delivery threshold, and formatting with ৳."
---

## Integer poisha, never floats

```ts
// packages/db/src/schema/catalog.ts
/** Money columns are integer poisha (৳1 = 100). Never store money as floats. */
```

`0.1 + 0.2` is `0.30000000000000004` in JavaScript. Adding prices as floats drifts by fractions of a poisha. Storing integers (৳1,299 = `129900`) makes every sum exact. The admin form takes taka and converts once: `price: Math.round(price.data * 100)`.

Display goes through one helper, which also refuses non-integers:

```ts
// packages/ui/src/money.ts
/** 129900 → "৳1,299" */
export function formatPrice(poisha: Poisha): string {
  if (!Number.isInteger(poisha)) throw new Error(`Money must be integer poisha, got ${poisha}`);
  return bdt.format(poisha / 100);
}
```

## Delivery fees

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

This matches how Bangladeshi couriers charge: a flat fee inside Dhaka city, a higher one outside. "Inside Dhaka" means the **district** is Dhaka, not the whole Dhaka division.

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

- It first rejects a non-integer or negative unit price and a quantity below 1.
- The discount is clamped between 0 and the subtotal, so a total can never go negative (ready for Phase 3 coupons).
- The fee is computed on the amount **after** discount.
- It is a pure function, so both the bag page preview and `placeOrder` call the same code. The total shown is the total charged.

## Variants from options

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

The admin types sizes `S, M, L` and colours `Black, Bone`; this returns the 6 combinations, and each becomes a variant row with its own SKU. `variantLabel` turns `{ Size: "M", Colour: "Black" }` into `"M / Black"` for the bag and invoice.
