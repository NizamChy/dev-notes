---
title: "COD checkout: একটা transaction যেটা কখনো oversell করে না"
summary: "placeOrder: দাম আবার পড়া, conditional UPDATE দিয়ে stock reserve, নির্দিষ্ট order-এ lock, snapshot লেখা।"
---

## Form validate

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

- Phone আগে **normalise** হয়: `+8801…`, `8801…`, `01…`, space বা dash সহ, সব `01XXXXXXXXX` হয়ে যায়।

```ts
// packages/core/src/phone.ts
const digits = input.replace(/[^\d]/g, "");
const local = digits.startsWith("880") ? digits.slice(2) : digits;
return /^01[3-9]\d{8}$/.test(local) ? local : null;
```

- Division আর district আসে `BD_LOCATIONS` থেকে (8টা division, 64টা district)। Cross-field `refine` জাল form-এ "Sylhet"-এর সাথে Dhaka-র district পাঠানো আটকায়।
- `paymentMethod: z.literal("cod")`: Phase 2 পর্যন্ত শুধু COD।

## placeOrder, ধাপে ধাপে

সব কিছু `db.transaction`-এর ভেতরে। কোনো ধাপ throw করলে কিছুই save হয় না, কোনো stock-ও কমে না।

**1. Database থেকে variant আবার পড়া।** দাম এখান থেকেই আসে, কখনো client থেকে না। Inactive variant বা active না এমন product হলে `UNAVAILABLE` throw।

**2. Line গুলো variant id দিয়ে sort।**

```ts
// packages/core/src/checkout.ts
// Lock rows in a fixed order (by variant id) so two concurrent checkouts can't deadlock.
const sorted = [...lines].sort((a, b) => a.v.localeCompare(b.v));
```

Checkout A যদি shirt তারপর trouser lock করে, আর B trouser তারপর shirt, তাহলে দুজনেই চিরকাল একজন আরেকজনের জন্য wait করে: deadlock। সবাই একই order-এ lock করলে এটা হতে পারে না।

**3. Conditional UPDATE দিয়ে stock reserve।**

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

এটা project-এর মূল idea। "Stock পড়ো, JS-এ check করো, তারপর লেখো"-তে race আছে: দুজন buyer-ই 1টা বাকি পড়ে, দুজনেই pass করে, stock হয় -1। এখানে check আর কমানো **একটা statement**। Postgres row lock করে; দ্বিতীয় buyer-এর `WHERE stock >= qty` নতুন value দেখে আর 0 row match করে। 0 row ফেরত মানে "যথেষ্ট নেই", আর error বলে কত বাকি আছে বা এইমাত্র sold out হয়েছে।

**4. Total হিসাব** `computeTotals` দিয়ে (section 8)।

**5. Unique number দিয়ে order insert, clash হলে আবার চেষ্টা।**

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

Number দেখতে `FR-261125-4821`-এর মতো: **Asia/Dhaka** time-এর তারিখ আর 4টা random digit। Clash হলে `onConflictDoNothing` কোনো row ফেরত দেয় না, তাই loop transaction fail না করে নতুন number try করে।

**6. বাকিগুলো লেখা:** `order_items` (snapshot), `inventory_movements` (`delta: -q`, `reason: "order"`), একটা `payments` row (`pending`), আর একটা `order_events` row ("Order placed (Cash on Delivery)")।

## Transaction-এর পর

```ts
// apps/web/src/app/actions.ts
await writeCart([]);
await rememberOrder(number);
redirect(`/order/${number}`);
```

Bag খালি করা হয় আর order number দ্বিতীয় একটা httpOnly cookie `feeror_orders`-এ রাখা হয়। এর ফলে **guest**-ও নিজের confirmation page খুলতে পারে। Page টা order দেখায় শুধু যে browser order দিয়েছে তাকে, বা তার signed-in মালিককে:

```ts
// apps/web/src/app/order/[number]/page.tsx
// Only the browser that placed the order, or its signed-in owner, may view it.
if (!order || !(mine.includes(order.number) || (user && order.userId === user.id))) notFound();
```

এই check না থাকলে যে কেউ `FR-...` number অনুমান করে অন্যের address আর phone number পড়তে পারত।
