---
title: "COD checkout: ekta transaction jeta kokhono oversell kore na"
summary: "placeOrder: dam abar pora, conditional UPDATE diye stock reserve, nirdishto order e lock, snapshot lekha."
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

- Phone age **normalise** hoy: `+8801…`, `8801…`, `01…`, space ba dash shoho, shob `01XXXXXXXXX` hoye jay.

```ts
// packages/core/src/phone.ts
const digits = input.replace(/[^\d]/g, "");
const local = digits.startsWith("880") ? digits.slice(2) : digits;
return /^01[3-9]\d{8}$/.test(local) ? local : null;
```

- Division ar district ashe `BD_LOCATIONS` theke (8 ta division, 64 ta district). Cross-field `refine` jal form e "Sylhet" er shathe Dhaka er district pathano atkay.
- `paymentMethod: z.literal("cod")`: Phase 2 porjonto shudhu COD.

## placeOrder, dhape dhape

Shob kichu `db.transaction` er bhetore. Kono dhap throw korle kichui save hoy na, kono stock o kome na.

**1. Database theke variant abar pora.** Dam ekhan thekei ashe, kokhono client theke na. Inactive variant ba active na emon product hole `UNAVAILABLE` throw.

**2. Line gulo variant id diye sort.**

```ts
// packages/core/src/checkout.ts
// Lock rows in a fixed order (by variant id) so two concurrent checkouts can't deadlock.
const sorted = [...lines].sort((a, b) => a.v.localeCompare(b.v));
```

Checkout A jodi shirt tarpor trouser lock kore, ar B trouser tarpor shirt, tahole duijon e chirokal ekjon arek jon er jonno wait kore: deadlock. Shobai eki order e lock korle eta hote pare na.

**3. Conditional UPDATE diye stock reserve.**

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

Eta project er mul idea. "Stock poro, JS e check koro, tarpor lekho" te race ache: duijon buyer e 1 ta baki pore, duijon e pass kore, stock hoy -1. Ekhane check ar komano **ekta statement**. Postgres row lock kore; ditiyo buyer er `WHERE stock >= qty` notun value dekhe ar 0 row match kore. 0 row ferot mane "jotheshto nai", ar error bole koto baki ache ba ekhoni sold out hoyeche.

**4. Total hishab** `computeTotals` diye (section 8).

**5. Unique number diye order insert, clash hole abar chesta.**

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

Number dekhte `FR-261125-4821` er moto: **Asia/Dhaka** time er tarikh ar 4 ta random digit. Clash hole `onConflictDoNothing` kono row ferot dey na, tai loop transaction fail na kore notun number try kore.

**6. Baki gulo lekha:** `order_items` (snapshot), `inventory_movements` (`delta: -q`, `reason: "order"`), ekta `payments` row (`pending`), ar ekta `order_events` row ("Order placed (Cash on Delivery)").

## Transaction er por

```ts
// apps/web/src/app/actions.ts
await writeCart([]);
await rememberOrder(number);
redirect(`/order/${number}`);
```

Bag khali kora hoy ar order number ditiyo ekta httpOnly cookie `feeror_orders` e rakha hoy. Er fole **guest** o nijer confirmation page khulte pare. Page ta order dekhay shudhu je browser order diyeche take, ba tar signed-in malik ke:

```ts
// apps/web/src/app/order/[number]/page.tsx
// Only the browser that placed the order, or its signed-in owner, may view it.
if (!order || !(mine.includes(order.number) || (user && order.userId === user.id))) notFound();
```

Ei check na thakle je keu `FR-...` number anuman kore onner address ar phone number porte parto.
