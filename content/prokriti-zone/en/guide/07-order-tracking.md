---
title: "Order tracking without an account"
summary: "Customers look up an order with order number + phone. Same error for both failures, so nobody can probe numbers."
---

There are no customer accounts. To check an order, the customer enters the order number from the success page and the phone used at checkout.

```ts
// src/app/(shop)/track-order/actions.ts
const orderNo = rawOrder.trim().toUpperCase().replace(/\s/g, "");
const phone = normalisePhone(rawPhone);

if (!/^PZ\d{6,12}$/.test(orderNo)) return { error: "সঠিক অর্ডার নম্বর দিন (যেমন PZ2611291234)।", values };
if (!BD_PHONE.test(phone)) return { error: "অর্ডারে দেওয়া মোবাইল নম্বরটি দিন।", values };

const { data, error } = await serviceClient()
  .from("orders")
  .select("order_no, status, created_at, zone_name, delivery_charge, total, order_items(product_name, variant_label, qty, line_total)")
  .eq("order_no", orderNo)
  .eq("phone", phone)
  .maybeSingle();
```

- Input is cleaned first: `pz 2611 291234` becomes `PZ2611291234`, and the phone goes through the same `normalisePhone` as checkout, so the match works.
- Both conditions are in **one query**. There is no "find the order, then compare phones" step.
- `order_items(...)` inside `select` is a PostgREST embedded resource: the items come in the same request through the foreign key.
- `maybeSingle()` returns `null` instead of an error when nothing matches.

## Not leaking information

```ts
// Same message for "no such order" and "wrong phone" so numbers can't be probed.
if (!data) return { error: "এই অর্ডার নম্বর ও মোবাইল নম্বরে কোনো অর্ডার পাওয়া যায়নি।", values };
```

If the app said "order exists but wrong phone", someone could try numbers and learn which orders exist. One message for both cases gives nothing away.

## Only what the customer needs

The `select` lists columns. Address, customer name and the admin's note are **not** returned. The secret-key client can read everything, so the column list is the real access control here. The result is also mapped to a small `TrackResult.order` object before it reaches the client component.

## Status labels

```ts
// src/lib/orders.ts
export const statusLabel: Record<OrderStatus, string> = {
  pending: "নতুন",
  confirmed: "কনফার্মড",
  shipped: "কুরিয়ারে পাঠানো",
  delivered: "ডেলিভারি হয়েছে",
  cancelled: "বাতিল",
};
```

The database keeps English enum values; the UI maps them to Bangla. `ORDER_STATUSES` is declared `as const`, so the `OrderStatus` type and the runtime list come from one source, and `isOrderStatus()` is a type guard for form input.
