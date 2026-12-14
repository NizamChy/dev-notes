---
title: "Order দেওয়া: দাম ঠিক করে server"
summary: "Browser-এর total কেন বাদ, cart line কীভাবে জোড়া আর check হয়, আর যে transaction order লেখে।"
---

```ts
// apps/api/src/modules/store/grocery-orders.ts
// Prices, discount and delivery charge are always computed here from the
// store's current data; the amounts the browser sends are ignored.
```

Browser যা পাঠায়, DevTools-এ সেটা edit করা যায়। API যদি body-র `totalAmount` বিশ্বাস করত, যে কেউ ৳1 দিয়ে পুরো cart কিনতে পারত। তাই request-কে ধরা হয় "এই item id আর quantity", বাকি সব নতুন করে হিসাব।

## ধাপে ধাপে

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

1. `requireUser`: session নেই → 401।
2. `readOrderBody` পুরোনো checkout-এর `FormData` (ভেতরে `orderObj` JSON string) অথবা plain JSON, দুটোই নেয়।
3. Store থাকতে হবে, active, banned না, closed না।
4. Duplicate line জোড়া হয়, তাই item দুবার add করে `maxPerOrder` ফাঁকি দেওয়া যায় না।
5. Item load হয় **শুধু এই store থেকে** (`eq(storeItems.storeId, store.id)`)। প্রতিটার available আর limit-এর মধ্যে থাকতে হবে, না হলে পরিষ্কার message সহ 409।
6. Shared rule থেকে total:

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

- Order বড় হলে → delivery charge কম।
- Percent discount `maximum_less`-এ আটকায়; discount কখনো subtotal-এর বেশি না।
- `pricing.test.ts`-এ unit test (যেমন subtotal 400, 10% → discount 40, total 420)।

## একটা transaction

```ts
const saved = await db.transaction(async (tx) => {
  const [{ seq }] = (await tx.execute<{ seq: string }>(sql`select nextval('order_number_seq')::text as seq`)).rows;
  const [o] = await tx.insert(orders).values({ code: `GRO-${dhakaDate()}-${seq}`, ... }).returning();
  const savedLines = await tx.insert(orderItems).values(lines.map((l) => ({ ...l, orderId: o!.id }))).returning();
  return { order: o!, lines: savedLines };
});
```

Order আর তার line এক সাথে save হয়, নয়তো কিছুই না: item ছাড়া order থাকে না। Code-এর date `Asia/Dhaka` ধরে, server-এর UTC ঘড়ি না।

## Client-এর দিক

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

- `useRef` guard double click-এ double order আটকায় (ref, state না, তাই re-render-এর অপেক্ষা ছাড়া সাথে সাথে বদলায়)।
- Success-এ: cart খালি, আর orders query invalidate, যাতে "My orders" আবার fetch করে।
- 401-এ: session শেষ, তাই local-এ logout করে আবার login form দেখায়।
