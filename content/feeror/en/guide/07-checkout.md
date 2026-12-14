---
title: "COD checkout: one transaction that never oversells"
summary: "placeOrder: re-read prices, reserve stock with a conditional UPDATE, lock in a fixed order, write snapshots."
---

## Validate the form

```ts
// packages/core/src/checkout.ts
phone: z
  .string()
  .transform((v) => normalizeBdPhone(v) ?? "")
  .refine((v) => v !== "", "Enter a valid Bangladeshi mobile number (01XXXXXXXXX)"),
// ...
paymentMethod: z.literal("cod"),
})
.refine((d) => isValidLocation(d.division, d.district), {
  path: ["district"],
  message: "District does not belong to the selected division",
});
```

- The phone is **normalised** first: `+8801…`, `8801…`, `01…` with spaces or dashes all become `01XXXXXXXXX`.

```ts
// packages/core/src/phone.ts
const digits = input.replace(/[^\d]/g, "");
const local = digits.startsWith("880") ? digits.slice(2) : digits;
return /^01[3-9]\d{8}$/.test(local) ? local : null;
```

- Division and district come from `BD_LOCATIONS` (8 divisions, 64 districts). The cross-field `refine` stops a forged form from sending "Sylhet" with a Dhaka district.
- `paymentMethod: z.literal("cod")`: only COD is accepted until Phase 2.

## placeOrder, step by step

Everything runs inside `db.transaction`. If any step throws, nothing is saved and no stock is taken.

**1. Re-read variants from the database.** Prices come from here, never from the client. An inactive variant or a non-active product throws `UNAVAILABLE`.

**2. Sort lines by variant id.**

```ts
// packages/core/src/checkout.ts
// Lock rows in a fixed order (by variant id) so two concurrent checkouts can't deadlock.
const sorted = [...lines].sort((a, b) => a.v.localeCompare(b.v));
```

If checkout A locks shirt then trousers while B locks trousers then shirt, each waits for the other forever: a deadlock. When everyone locks in the same order, that cannot happen.

**3. Reserve stock with a conditional UPDATE.**

```ts
// packages/core/src/checkout.ts
// Reserve stock. The WHERE stock >= qty guard makes this safe under concurrency.
const updated = await tx
  .update(productVariants)
  .set({ stock: sql`${productVariants.stock} - ${line.q}` })
  .where(and(eq(productVariants.id, v.id), gte(productVariants.stock, line.q)))
  .returning({ id: productVariants.id });
if (updated.length === 0) {
```

This is the core idea of the project. "Read stock, check in JS, then write" has a race: two buyers both read 1 left, both pass, stock becomes -1. Here the check and the decrement are **one statement**. Postgres locks the row; the second buyer's `WHERE stock >= qty` sees the new value and matches 0 rows. Zero rows returned means "not enough", and the error says how many are left or that it just sold out.

**4. Compute totals** with `computeTotals` (section 8).

**5. Insert the order with a unique number, retrying on clash.**

```ts
// packages/core/src/checkout.ts
for (let attempt = 0; attempt < 5 && !order; attempt++) {
  const number = orderNumber();
  const [row] = await tx
    .insert(orders)
    .values({ /* ... */ })
    .onConflictDoNothing({ target: orders.number })
    .returning({ id: orders.id, number: orders.number });
  order = row;
}
```

The number looks like `FR-261125-4821`: the date in **Asia/Dhaka** time plus 4 random digits. `onConflictDoNothing` returns no row on a clash, so the loop tries a new number instead of failing the transaction.

**6. Write the rest:** `order_items` (snapshots), `inventory_movements` (`delta: -q`, `reason: "order"`), a `payments` row (`pending`), and an `order_events` row ("Order placed (Cash on Delivery)").

## After the transaction

```ts
// apps/web/src/app/actions.ts
await writeCart([]);
await rememberOrder(number);
redirect(`/order/${number}`);
```

The bag is cleared and the order number is saved in a second httpOnly cookie, `feeror_orders`. That lets a **guest** open their confirmation page. The page only shows the order to the browser that placed it, or to its signed-in owner:

```ts
// apps/web/src/app/order/[number]/page.tsx
// Only the browser that placed the order, or its signed-in owner, may view it.
if (!order || !(mine.includes(order.number) || (user && order.userId === user.id))) notFound();
```

Without that check, anyone could guess `FR-...` numbers and read other people's addresses and phone numbers.
