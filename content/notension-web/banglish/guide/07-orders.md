---
title: "Order dewa: dam thik kore server"
summary: "Browser er total keno bad, cart line kivabe jora ar check hoy, ar je transaction order lekhe."
---

```ts
// apps/api/src/modules/store/grocery-orders.ts
// Prices, discount and delivery charge are always computed here from the
// store's current data; the amounts the browser sends are ignored.
```

Browser ja pathay, DevTools e sheta edit kora jay. API jodi body r `totalAmount` bishwas korto, je keu ৳1 diye puro cart kinte parto. Tai request ke dhora hoy "ei item id ar quantity", baki shob notun kore hishab.

## Dhape dhape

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

1. `requireUser`: session nai → 401.
2. `readOrderBody` purono checkout er `FormData` (bhitore `orderObj` JSON string) othoba plain JSON, duitai ney.
3. Store thakte hobe, active, banned na, closed na.
4. Duplicate line jora hoy, tai item duibar add kore `maxPerOrder` fanki deya jay na.
5. Item load hoy **shudhu ei store theke** (`eq(storeItems.storeId, store.id)`). Protitar available ar limit er moddhe thakte hobe, na hole clear message shoho 409.
6. Shared rule theke total:

```ts
const subtotal = Math.round(lines.reduce((t, l) => t + (l.salePrice ?? 0) * l.quantity, 0) * 100) / 100;
const totals = orderTotals(toLegacyStore(store), subtotal);
```

## Pricing rule (shared)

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

- Order boro hole → delivery charge kom.
- Percent discount `maximum_less` e atke; discount kokhono subtotal er beshi na.
- `pricing.test.ts` e unit test (jemon subtotal 400, 10% → discount 40, total 420).

## Ekta transaction

```ts
const saved = await db.transaction(async (tx) => {
  const [{ seq }] = (await tx.execute<{ seq: string }>(sql`select nextval('order_number_seq')::text as seq`)).rows;
  const [o] = await tx.insert(orders).values({ code: `GRO-${dhakaDate()}-${seq}`, ... }).returning();
  const savedLines = await tx.insert(orderItems).values(lines.map((l) => ({ ...l, orderId: o!.id }))).returning();
  return { order: o!, lines: savedLines };
});
```

Order ar tar line ek shathe save hoy, noyto kichui na: item chara order thake na. Code er date `Asia/Dhaka` dhore, server er UTC ghori na.

## Client er dik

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

- `useRef` guard double click e double order atkay (ref, state na, tai re-render er opekkha chara shathe shathe bodlay).
- Success e: cart khali, ar orders query invalidate, jate "My orders" abar fetch kore.
- 401 e: session sesh, tai local e logout kore abar login form dekhay.
