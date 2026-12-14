---
title: "Account chara order tracking"
summary: "Customer order number + phone diye order khoje. Duita fail er jonno eki error, tai keu number probe korte pare na."
---

Customer account nai. Order dekhte customer success page er order number ar checkout e deya phone dey.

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

- Input age porishkar: `pz 2611 291234` hoye jay `PZ2611291234`, ar phone checkout er eki `normalisePhone` diye jay, tai match kore.
- Duita condition **ek query** te. "Age order khujo, pore phone milao" emon kono dhap nai.
- `select` er bhitore `order_items(...)` holo PostgREST embedded resource: foreign key diye item gulo eki request e ashe.
- Kichu na mille `maybeSingle()` error na diye `null` dey.

## Tottho leak na kora

```ts
// Same message for "no such order" and "wrong phone" so numbers can't be probed.
if (!data) return { error: "এই অর্ডার নম্বর ও মোবাইল নম্বরে কোনো অর্ডার পাওয়া যায়নি।", values };
```

App jodi bolto "order ache kintu phone bhul", tahole keu number try kore jante parto kon order ache. Duitar jonno ek message kichui fash kore na.

## Shudhu ja dorkar

`select` e column list kora. Address, customer er naam ar admin er note **return hoy na**. Secret-key client shob porte pare, tai ekhane column list i ashol access control. Result client component e jawar age choto ekta `TrackResult.order` object e map hoy.

## Status label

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

Database e English enum value; UI te Bangla. `ORDER_STATUSES` `as const` diye declare, tai `OrderStatus` type ar runtime list ek jayga theke ashe, ar `isOrderStatus()` form input er jonno type guard.
