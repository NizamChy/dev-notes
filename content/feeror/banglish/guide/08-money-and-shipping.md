---
title: "Poisha te taka, ar Bangladesh er delivery fee"
summary: "Integer money, Dhaka bonam baire fee, free delivery er shima, ar ৳ diye format."
---

## Integer poisha, kokhono float na

```ts
// packages/db/src/schema/catalog.ts
/** Money columns are integer poisha (৳1 = 100). Never store money as floats. */
```

JavaScript e `0.1 + 0.2` holo `0.30000000000000004`. Float e dam jog korle poisha er bhagnangsho e gondogol hoy. Integer rakhle (৳1,299 = `129900`) protita jog thik thake. Admin form taka ney ar ekbar e convert kore: `price: Math.round(price.data * 100)`.

Dekhano hoy ekta helper diye, jeta non-integer refuse o kore:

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

Bangladesh er courier ra emon bhabei charge kore: Dhaka city te ekta flat fee, baire beshi. "Inside Dhaka" mane **district** Dhaka, puro Dhaka division na.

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

- Age non-integer ba negative unit price ar 1 er kom quantity refuse kore.
- Discount 0 ar subtotal er moddhe atkano, tai total kokhono negative hoy na (Phase 3 coupon er jonno ready).
- Fee hishab hoy discount er **porer** amount e.
- Eta pure function, tai bag page er preview ar `placeOrder` duijon eki code dake. Ja dekhano hoy, thik tai charge hoy.

## Option theke variant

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

Admin size `S, M, L` ar colour `Black, Bone` type kore; eta 6 ta combination ferot dey, ar protita nijer SKU shoho ekta variant row hoy. `variantLabel` `{ Size: "M", Colour: "Black" }` ke `"M / Black"` banay, bag ar invoice er jonno.
