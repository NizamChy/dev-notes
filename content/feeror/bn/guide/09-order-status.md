---
title: "Order status state machine আর stock audit"
summary: "Allowed move data হিসেবে, status বদলানোর সময় row lock, cancel/return-এ restock, COD delivery-তে paid।"
---

## Allowed move গুলো একটা table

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

`if`-এর chain-এর বদলে table কেন: rule গুলো এক জায়গায় দেখা যায়, test করা সহজ, আর admin UI শুধু allowed move-এর button দেখাতে পারে। `cancelled` আর `returned` final। Ship হয়ে যাওয়া parcel "cancel" করা যায় না; শুধু "returned" হয়ে ফেরত আসতে পারে।

## changeOrderStatus

```ts
// packages/core/src/admin.ts
const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
if (!order) throw new AdminError("Order not found");
if (!canTransition(order.status, to)) {
  throw new AdminError(`Cannot move an order from ${order.status} to ${to}`);
}
```

`.for("update")` হলো `SELECT ... FOR UPDATE`: transaction শেষ না হওয়া পর্যন্ত order row lock থাকে। দুজন staff একই মুহূর্তে "Cancel" click করলে দ্বিতীয়জন wait করে, তারপর দেখে `cancelled`, আর `canTransition("cancelled", "cancelled")` false। Lock না থাকলে দুজনেই restock করত, stock দুইবার বাড়ত।

## Payment status order-কে follow করে

```ts
// packages/core/src/admin.ts
const paymentStatus =
  to === "delivered" && order.paymentMethod === "cod"
    ? "paid"
    : to === "returned" && order.paymentStatus === "paid"
      ? "refunded"
      : order.paymentStatus;
```

- COD: courier delivery-তে cash নেয়, তাই `delivered` মানে `paid`।
- Paid order return হলে `refunded`।
- Unpaid order cancel হলে তার payment record `failed` (payment কখনো হয়নি)।

## Cancel আর return-এ restock

```ts
// packages/core/src/order-status.ts
/** Moving into these statuses puts the items back into stock. */
export function restocksOn(to: OrderStatus): boolean {
  return to === "cancelled" || to === "returned";
}
```

প্রতিটা order item-এর জন্য stock quantity পরিমাণে বাড়ে, আর `reason: "cancel"` বা `"return"` আর staff-এর id সহ একটা `inventory_movements` row লেখা হয়। যে item-এর variant delete হয়ে গেছে (`variantId` null), তা skip হয়। প্রতিটা change-এ একটা `order_events` row-ও যোগ হয়, তাই order page-এ কে কী করল তার timeline দেখা যায়।

## হাতে stock adjust

```ts
// packages/core/src/admin.ts
.where(and(eq(productVariants.id, variantId), sql`${productVariants.stock} + ${delta} >= 0`))
.returning({ id: productVariants.id });
if (updated.length === 0) throw new AdminError("Stock cannot go below zero");
```

Checkout-এর মতোই pattern: guard `WHERE`-এ, তাই দুজন একসাথে edit করলেও stock কখনো negative হয় না।

## Dashboard-এর সংখ্যা

`dashboardStats()` আজকের sales আর order গোনে **Asia/Dhaka**-র দিন শুরু ধরে, UTC না (না হলে "আজ" শুরু হতো local time সকাল 6টায়)। Postgres `filter (where ...)` দিয়ে cancelled আর returned order sales থেকে বাদ। Low stock মানে active variant-এ `stock <= lowStockThreshold`।
