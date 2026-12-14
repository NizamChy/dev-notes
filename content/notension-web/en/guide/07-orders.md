---
title: "Placing an order: the server decides the price"
summary: "Why the browser's totals are ignored, how cart lines are merged and checked, and the transaction that writes the order."
---

```ts
// apps/api/src/modules/store/grocery-orders.ts
// Prices, discount and delivery charge are always computed here from the
// store's current data; the amounts the browser sends are ignored.
```

Anything the browser sends can be edited in DevTools. If the API trusted `totalAmount` from the body, anyone could pay ৳1 for a full cart. So the request is treated as "these item ids and quantities", and everything else is recalculated.

## Step by step

```ts
.post(`${P}/order`, requireUser, async (c) => {
  const parsed = contract.placeOrderInput.safeParse(await readOrderBody(c));
  ...
  if (!store || !store.isActive || store.isBanned) return fail(c, 404, "Store not found");
  if (store.isClosed) return fail(c, 409, "This store is closed right now");

  // Same item twice in the cart counts once with the quantities added.
  const wanted = new Map<string, number>();
  for (const line of input.orderItems) wanted.set(line._id, (wanted.get(line._id) ?? 0) + line.quantity);
```

1. `requireUser`: no session → 401.
2. `readOrderBody` accepts the old checkout's `FormData` with an `orderObj` JSON string, or plain JSON.
3. The store must exist, be active, not banned, not closed.
4. Duplicate lines are merged, so `maxPerOrder` can't be bypassed by adding the item twice.
5. Items are loaded **from this store only** (`eq(storeItems.storeId, store.id)`). Each must be available and within its limit, otherwise 409 with a clear message.
6. Totals from the shared rule:

```ts
const subtotal = Math.round(lines.reduce((t, l) => t + (l.salePrice ?? 0) * l.quantity, 0) * 100) / 100;
const totals = orderTotals(toLegacyStore(store), subtotal);
```

## The pricing rule (shared)

```ts
// packages/shared/src/pricing.ts
const shippingCharge =
  total >= rules.min_purchage_amount ? rules.min_delivery_charge : rules.max_delivery_charge;

let discount = 0;
if (rules.less > 0 && rules.maximum_less > 0 && total >= rules.minimum_order_for_less) {
  discount = (rules.less_type || "Percent") === "Percent"
    ? Math.min((rules.less / 100) * total, rules.maximum_less)
    : rules.less;
}
discount = round2(Math.min(discount, total));
```

- Big enough order → lower delivery charge.
- Percent discount capped at `maximum_less`; a discount never exceeds the subtotal.
- Unit tested in `pricing.test.ts` (e.g. subtotal 400 with 10% → discount 40, total 420).

## One transaction

```ts
const saved = await db.transaction(async (tx) => {
  const [{ seq }] = (await tx.execute<{ seq: string }>(sql`select nextval('order_number_seq')::text as seq`)).rows;
  const [o] = await tx.insert(orders).values({ code: `GRO-${dhakaDate()}-${seq}`, ... }).returning();
  const savedLines = await tx.insert(orderItems).values(lines.map((l) => ({ ...l, orderId: o!.id }))).returning();
  return { order: o!, lines: savedLines };
});
```

The order and its lines are saved together or not at all: no order without items. The date in the code uses `Asia/Dhaka`, not the server's UTC clock.

## The client side

```ts
// apps/web/src/hooks/grocery/usePlaceGroceryOrder.ts
// Ignore repeat clicks while an order request is still in flight.
if (orderInFlight.current) return;
orderInFlight.current = true;
...
void qc.invalidateQueries({ queryKey: queryKeys.grocery.orders(id) });
...
if (error?.response?.status === 401) { Cookies.remove("user_info"); logout(); ... }
```

- A `useRef` guard stops double orders from a double click (a ref, not state, so it updates instantly without waiting for a re-render).
- On success: clear the cart and invalidate the orders query so "My orders" refetches.
- On 401: the session expired, so log out locally and show the login form again.
