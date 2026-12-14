---
title: "Account ছাড়া order tracking"
summary: "Customer order number + phone দিয়ে order খোঁজে। দুটো fail-এর জন্য একই error, তাই কেউ number probe করতে পারে না।"
---

Customer account নেই। Order দেখতে customer success page-এর order number আর checkout-এ দেওয়া phone দেয়।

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

- Input আগে পরিষ্কার: `pz 2611 291234` হয়ে যায় `PZ2611291234`, আর phone checkout-এর একই `normalisePhone` দিয়ে যায়, তাই match করে।
- দুটো condition **এক query**-তে। "আগে order খোঁজো, পরে phone মেলাও" এমন কোনো ধাপ নেই।
- `select`-এর ভেতরে `order_items(...)` হলো PostgREST embedded resource: foreign key দিয়ে item-গুলো একই request-এ আসে।
- কিছু না মিললে `maybeSingle()` error না দিয়ে `null` দেয়।

## তথ্য leak না করা

```ts
// Same message for "no such order" and "wrong phone" so numbers can't be probed.
if (!data) return { error: "এই অর্ডার নম্বর ও মোবাইল নম্বরে কোনো অর্ডার পাওয়া যায়নি।", values };
```

App যদি বলত "order আছে কিন্তু phone ভুল", তাহলে কেউ number try করে জানতে পারত কোন order আছে। দুটোর জন্য এক message কিছুই ফাঁস করে না।

## শুধু যা দরকার

`select`-এ column list করা। Address, customer-এর নাম আর admin-এর note **return হয় না**। Secret-key client সব পড়তে পারে, তাই এখানে column list-ই আসল access control। Result client component-এ যাওয়ার আগে ছোট একটা `TrackResult.order` object-এ map হয়।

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

Database-এ English enum value; UI-তে বাংলা। `ORDER_STATUSES` `as const` দিয়ে declare, তাই `OrderStatus` type আর runtime list এক জায়গা থেকে আসে, আর `isOrderStatus()` form input-এর জন্য type guard।
