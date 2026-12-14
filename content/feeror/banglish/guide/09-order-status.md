---
title: "Order status state machine ar stock audit"
summary: "Allowed move data hishebe, status bodlanor shomoy row lock, cancel/return e restock, COD delivery te paid."
---

## Allowed move gulo ekta table

```ts
// packages/core/src/order-status.ts
/** Allowed status moves. Anything not listed is rejected. */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};
```

```text
pending → confirmed → packed → shipped → delivered
   ↓          ↓          ↓         ↓          ↓
cancelled  cancelled  cancelled  returned   returned
```

`if` er chain er bodole table keno: rule gulo ek jaygay dekha jay, test kora shohoj, ar admin UI shudhu allowed move er button dekhate pare. `cancelled` ar `returned` final. Ship hoye jawa parcel "cancel" kora jay na; shudhu "returned" hoye ferot ashte pare.

## changeOrderStatus

```ts
// packages/core/src/admin.ts
const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
if (!order) throw new AdminError("Order not found");
if (!canTransition(order.status, to)) {
  throw new AdminError(`Cannot move an order from ${order.status} to ${to}`);
}
```

`.for("update")` holo `SELECT ... FOR UPDATE`: transaction shesh na howa porjonto order row lock thake. Duijon staff ekoi muhurte "Cancel" click korle ditiyo jon wait kore, tarpor dekhe `cancelled`, ar `canTransition("cancelled", "cancelled")` false. Lock na thakle duijon e restock korto, stock duibar barto.

## Payment status order ke follow kore

```ts
// packages/core/src/admin.ts
const paymentStatus =
  to === "delivered" && order.paymentMethod === "cod"
    ? "paid"
    : to === "returned" && order.paymentStatus === "paid"
      ? "refunded"
      : order.paymentStatus;
```

- COD: courier delivery te cash ney, tai `delivered` mane `paid`.
- Paid order return hole `refunded`.
- Unpaid order cancel hole tar payment record `failed` (payment kokhono hoyni).

## Cancel ar return e restock

```ts
// packages/core/src/order-status.ts
/** Moving into these statuses puts the items back into stock. */
export function restocksOn(to: OrderStatus): boolean {
  return to === "cancelled" || to === "returned";
}
```

Protita order item er jonno stock quantity porimane bare, ar `reason: "cancel"` ba `"return"` ar staff er id shoho ekta `inventory_movements` row lekha hoy. Jei item er variant delete hoye geche (`variantId` null), ta skip hoy. Protita change e ekta `order_events` row o jog hoy, tai order page e ke ki korlo tar timeline dekha jay.

## Haate stock adjust

```ts
// packages/core/src/admin.ts
.where(and(eq(productVariants.id, variantId), sql`${productVariants.stock} + ${delta} >= 0`))
.returning({ id: productVariants.id });
if (updated.length === 0) throw new AdminError("Stock cannot go below zero");
```

Checkout er motoi pattern: guard `WHERE` e, tai duijon ekshathe edit korleo stock kokhono negative hoy na.

## Dashboard er shonkhya

`dashboardStats()` ajker sales ar order gone **Asia/Dhaka** er din shuru dhore, UTC na (na hole "aj" shuru hoto local time shokal 6 tay). Postgres `filter (where ...)` diye cancelled ar returned order sales theke bad. Low stock mane active variant e `stock <= lowStockThreshold`.
