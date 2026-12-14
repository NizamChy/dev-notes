---
title: "Shop orders: price, stock, status flow"
summary: "Price always comes from the DB, stock is reduced atomically, and the order status is a state machine."
---

## Creating an order

```ts
// If the same product comes twice, merge it into one line
const qty = new Map<string, number>();
for (const item of data.items) qty.set(item.productId, (qty.get(item.productId) ?? 0) + item.quantity);

const products = await prisma.product.findMany({ where: { id: { in: [...qty.keys()] }, isActive: true } });
if (products.length !== qty.size) throw ApiError.badRequest("Some products in your cart are no longer available...");

// Price always from the DB, never from the client
const items = products.map((p) => ({ productId: p.id, name: p.name, image: p.image, priceCents: p.priceCents, quantity: qty.get(p.id)! }));
const totalCents = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);

await prisma.order.create({ data: { ..., totalCents, items: { create: items } } });
```

- The client only sends `productId` and `quantity`. Even if the cart has a price, the server ignores it, because anyone can use DevTools to send a price of `1`.
- `items: { create: items }` is a **nested write**: the order and all its items are created in one query, in the same transaction.
- `findMany({ id: { in: [...] } })` loads all products in one query. A separate query for each product in a loop would be the N+1 problem.

## Reducing stock at payment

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

The same trick as section 7: reduce only if `stock >= quantity`. If the third item is out of stock, it throws, and the reductions for the first two are rolled back as well. Either every item's stock goes down, or none does.

## The status state machine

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

An admin can't move a DELIVERED order back to PENDING by mistake. All the rules are in one object, so they are easy to read and change. One more rule: an unpaid order can't be SHIPPED.

## Stock goes back on cancel

```ts
if (status === "CANCELLED" && order.paymentStatus === "PAID") {
  for (const item of order.items) {
    if (item.productId) await tx.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
  }
}
```

When a paid order is cancelled, the stock that was reduced is added back, in the same transaction. `item.productId` can be null (the product was deleted, `onDelete: SetNull`), hence the check.

## Snapshot in the order item

`OrderItem` keeps a copy of `name`, `image` and `priceCents`. Even if the product price goes up tomorrow, the old invoice shows the price at the time of purchase.
