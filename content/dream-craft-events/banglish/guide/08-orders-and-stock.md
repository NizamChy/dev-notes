---
title: "Shop order: price, stock, status flow"
summary: "Price shob shomoy DB theke, stock atomic vabe komano, ar order status er state machine."
---

## Order banano

```ts
// Eki product duibar ashle ek line e jog
const qty = new Map<string, number>();
for (const item of data.items) qty.set(item.productId, (qty.get(item.productId) ?? 0) + item.quantity);

const products = await prisma.product.findMany({ where: { id: { in: [...qty.keys()] }, isActive: true } });
if (products.length !== qty.size) throw ApiError.badRequest("Some products in your cart are no longer available...");

// Price shob shomoy DB theke, client theke kokhono na
const items = products.map((p) => ({ productId: p.id, name: p.name, image: p.image, priceCents: p.priceCents, quantity: qty.get(p.id)! }));
const totalCents = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);

await prisma.order.create({ data: { ..., totalCents, items: { create: items } } });
```

- Client shudhu `productId` ar `quantity` pathay. Cart e price thakleo server seta dekhe na, karon DevTools diye price `1` kore pathano jay.
- `items: { create: items }` holo **nested write**: order ar tar shob item ek query te, eki transaction e toiri hoy.
- `findMany({ id: { in: [...] } })` ek query te shob product ane. Loop e protita product er jonno alada query korle N+1 problem hoto.

## Payment e stock komano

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

Section 7 er eki trick: `stock >= quantity` hole tobei komao. Tritiyo item er stock na thakle throw, ar prothom duitar komano o rollback hoye jay. Hoy shob item er stock kome, na hoy kono tai na.

## Status er state machine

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

Admin bhul kore DELIVERED order ke PENDING e ferot nite parbe na. Shob niyom ekta object e, tai porte ar bodlate shohoj. Arekta niyom: unpaid order SHIPPED kora jay na.

## Cancel korle stock ferot

```ts
if (status === "CANCELLED" && order.paymentStatus === "PAID") {
  for (const item of order.items) {
    if (item.productId) await tx.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
  }
}
```

Paid order cancel hole je stock komechilo ta abar barano hoy, eki transaction e. `item.productId` null hote pare (product delete hoyeche, `onDelete: SetNull`), tai check.

## Order item e snapshot

`OrderItem` e `name`, `image`, `priceCents` copy hoye thake. Kal product er dam barle o purono invoice e kena shomoyer dam e dekhabe.
