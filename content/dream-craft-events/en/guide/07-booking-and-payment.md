---
title: "Booking and payment: no overselling"
summary: "Seats are not held at booking, they are taken at payment. An atomic conditional update without a lock, compared with EventHive's FOR UPDATE."
---

## Two steps

```text
POST /api/bookings         → PENDING booking, seats not reduced yet
POST /api/bookings/:id/pay → success: reserve seats + PAID   |   fail: FAILED (402)
```

**Why aren't seats reduced at booking?** Many users create a booking but never pay. If seats were reduced then, the event would show "sold out" and real buyers couldn't buy. So seats are taken only after the money comes in.

Creating a booking has a quick check (409 if `seatsLeft < quantity`), but that is only for a nicer message. The real guarantee is at payment.

## Atomic seat reservation

```ts
const paid = await prisma.$transaction(async (tx) => {
  const reserved = await tx.event.updateMany({
    where: { id: booking.eventId, seatsSold: { lte: booking.event.totalSeats - booking.quantity } },
    data: { seatsSold: { increment: booking.quantity } },
  });
  if (reserved.count === 0) throw ApiError.conflict("Sorry, there are not enough seats left for this booking");

  const updated = await tx.booking.updateMany({
    where: { id, status: { in: ["PENDING", "FAILED"] } },
    data: { status: "PAID", paidAt: new Date(), transactionId: `DEMO-${randomUUID()}` },
  });
  if (updated.count === 0) throw ApiError.conflict("This booking was already processed");

  return tx.booking.findUniqueOrThrow({ where: { id }, include: { event: eventSummary } });
});
```

In SQL, the first query becomes:

```sql
UPDATE "Event" SET "seatsSold" = "seatsSold" + 2
WHERE id = $1 AND "seatsSold" <= $2;   -- $2 = totalSeats - quantity
```

The check and the update are **in one statement**. Postgres locks the row while updating it, so if two requests come at once:

```text
Event: 3 seats, seatsSold = 1. A and B both want 2 (seatsSold must be <= 1)
  A: UPDATE ... WHERE seatsSold <= 1 → 1 row, seatsSold = 3
  B: waits for A's commit → checks again: 3 <= 1? no → 0 rows → 409
```

`count === 0` means the condition didn't match, so we throw, and `$transaction` rolls back.

## Compared with EventHive

| | EventHive | Dream Craft |
| --- | --- | --- |
| Method | `SELECT ... FOR UPDATE`, then check in JS, then `UPDATE` | One `UPDATE ... WHERE condition` |
| Queries | 3 | 1 |
| Holds the lock | Until the transaction ends | Only for that statement |
| Better when | The check has a lot of logic and needs JS | The check is one simple condition |

Prisma has no direct API for `FOR UPDATE` (you'd need `$queryRaw`). But here the condition is simple, so a conditional update is smaller and faster. You can also call this **optimistic** style: don't take a lock first, only write if the condition matches.

## Paying twice (idempotency)

```ts
where: { id, status: { in: ["PENDING", "FAILED"] } }
```

The user pressed "Pay" twice, or the gateway callback arrived twice. The first one makes it PAID, the second gets `count 0` → 409, and seats are not reduced twice (the whole transaction rolls back). You can retry from FAILED, but not from PAID.

## Status codes

- **402 Payment Required**: card declined. The booking becomes FAILED and can be retried.
- **409 Conflict**: seats are gone, or already paid. The request is fine, but it doesn't fit the server's current state.
- A paid booking can't be cancelled online (400). Only PENDING/FAILED can be cancelled.

## Adding a real gateway

The body of `POST /:id/pay` has to be replaced with the success callback from SSLCommerz/bKash/Stripe. The reservation logic inside the transaction stays the same. The callback must verify the gateway's signature, otherwise anyone could send "success" themselves.
