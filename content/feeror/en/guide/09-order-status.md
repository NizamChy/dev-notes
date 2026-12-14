---
title: "Order status state machine and stock audit"
summary: "Allowed moves as data, a row lock while changing status, restock on cancel/return, COD paid on delivery."
---

## The allowed moves are a table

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

Why a table instead of `if` chains: the rules are visible in one place, easy to test, and the admin UI can show only the buttons for allowed moves. `cancelled` and `returned` are final. A shipped parcel cannot be "cancelled"; it can only come back as "returned".

## changeOrderStatus

```ts
// packages/core/src/admin.ts
const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
if (!order) throw new AdminError("Order not found");
if (!canTransition(order.status, to)) {
  throw new AdminError(`Cannot move an order from ${order.status} to ${to}`);
}
```

`.for("update")` is `SELECT ... FOR UPDATE`: the order row is locked until the transaction ends. If two staff members click "Cancel" at the same moment, the second one waits, then sees `cancelled`, and `canTransition("cancelled", "cancelled")` is false. Without the lock, both could restock and the stock would be added twice.

## Payment status follows the order

```ts
// packages/core/src/admin.ts
const paymentStatus =
  to === "delivered" && order.paymentMethod === "cod"
    ? "paid"
    : to === "returned" && order.paymentStatus === "paid"
      ? "refunded"
      : order.paymentStatus;
```

- COD: the courier collects cash on delivery, so `delivered` means `paid`.
- A returned paid order becomes `refunded`.
- A cancelled unpaid order's payment record becomes `failed` (it never happened).

## Restock on cancel and return

```ts
// packages/core/src/order-status.ts
/** Moving into these statuses puts the items back into stock. */
export function restocksOn(to: OrderStatus): boolean {
  return to === "cancelled" || to === "returned";
}
```

For each order item, stock goes up by the quantity and an `inventory_movements` row is written with `reason: "cancel"` or `"return"` and the staff member's id. Items whose variant was deleted (`variantId` is null) are skipped. Every change also adds an `order_events` row, so the order page shows a timeline of who did what.

## Manual stock adjustment

```ts
// packages/core/src/admin.ts
.where(and(eq(productVariants.id, variantId), sql`${productVariants.stock} + ${delta} >= 0`))
.returning({ id: productVariants.id });
if (updated.length === 0) throw new AdminError("Stock cannot go below zero");
```

Same pattern as checkout: the guard is in the `WHERE`, so stock can never go negative, even with two people editing at once.

## Dashboard numbers

`dashboardStats()` counts today's sales and orders using the start of the day in **Asia/Dhaka**, not UTC (otherwise "today" would start at 6 AM local time). Cancelled and returned orders are left out of sales with a Postgres `filter (where ...)` clause. Low stock means `stock <= lowStockThreshold` on active variants.
