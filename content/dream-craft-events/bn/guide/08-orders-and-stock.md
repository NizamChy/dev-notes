---
title: "Shop order: price, stock, status flow"
summary: "Price সব সময় DB থেকে, stock atomic ভাবে কমানো, আর order status এর state machine।"
---

## Order বানানো

```ts
// একই product দুইবার আসলে এক line এ যোগ
const qty = new Map<string, number>();
for (const item of data.items) qty.set(item.productId, (qty.get(item.productId) ?? 0) + item.quantity);

const products = await prisma.product.findMany({ where: { id: { in: [...qty.keys()] }, isActive: true } });
if (products.length !== qty.size) throw ApiError.badRequest("Some products in your cart are no longer available...");

// Price সব সময় DB থেকে, client থেকে কখনো না
const items = products.map((p) => ({ productId: p.id, name: p.name, image: p.image, priceCents: p.priceCents, quantity: qty.get(p.id)! }));
const totalCents = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);

await prisma.order.create({ data: { ..., totalCents, items: { create: items } } });
```

- Client শুধু `productId` আর `quantity` পাঠায়। Cart এ price থাকলেও server সেটা দেখে না, কারণ DevTools দিয়ে price `1` করে পাঠানো যায়।
- `items: { create: items }` হলো **nested write**: order আর তার সব item এক query তে, একই transaction এ তৈরি হয়।
- `findMany({ id: { in: [...] } })` এক query তে সব product আনে। Loop এ প্রতিটা product এর জন্য আলাদা query করলে N+1 problem হতো।

## Payment এ stock কমানো

```ts
await prisma.$transaction(async (tx) => {
  for (const item of order.items) {
    const updated = await tx.product.updateMany({
      where: { id: item.productId, stock: { gte: item.quantity } },
      data: { stock: { decrement: item.quantity } },
    });
    if (updated.count === 0) throw ApiError.conflict(`Not enough stock left for ${item.name}`);
  }
  await tx.order.updateMany({ where: { id, paymentStatus: { in: ["PENDING", "FAILED"] } }, data: { paymentStatus: "PAID", status: "PROCESSING", ... } });
});
```

Section 7 এর একই trick: `stock >= quantity` হলে তবেই কমাও। তৃতীয় item এর stock না থাকলে throw, আর প্রথম দুইটার কমানোও rollback হয়ে যায়। হয় সব item এর stock কমে, না হয় কোনোটাই না।

## Status এর state machine

```ts
const transitions: Record<string, string[]> = {
  PENDING:    ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED:    ["DELIVERED"],
  DELIVERED:  [],
  CANCELLED:  [],
};
if (!transitions[order.status]?.includes(status)) {
  throw ApiError.badRequest(`An order cannot move from ${order.status} to ${status}`);
}
```

```text
PENDING ──► PROCESSING ──► SHIPPED ──► DELIVERED
   │            │
   └────────────┴──► CANCELLED
```

Admin ভুল করে DELIVERED order কে PENDING এ ফেরত নিতে পারবে না। সব নিয়ম একটা object এ, তাই পড়তে আর বদলাতে সহজ। আরেকটা নিয়ম: unpaid order SHIPPED করা যায় না।

## Cancel করলে stock ফেরত

```ts
if (status === "CANCELLED" && order.paymentStatus === "PAID") {
  for (const item of order.items) {
    if (item.productId) await tx.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
  }
}
```

Paid order cancel হলে যে stock কমেছিল তা আবার বাড়ানো হয়, একই transaction এ। `item.productId` null হতে পারে (product delete হয়েছে, `onDelete: SetNull`), তাই check।

## Order item এ snapshot

`OrderItem` এ `name`, `image`, `priceCents` copy হয়ে থাকে। কাল product এর দাম বাড়লেও পুরনো invoice এ কেনার সময়ের দামই দেখাবে।
