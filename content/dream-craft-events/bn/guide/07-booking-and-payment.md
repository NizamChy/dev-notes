---
title: "Booking আর payment: oversell হবে না"
summary: "Booking এ seat ধরে রাখা হয় না, payment এ হয়। Lock ছাড়া atomic conditional update, আর EventHive এর FOR UPDATE এর সাথে তুলনা।"
---

## দুইটা ধাপ

```text
POST /api/bookings         → PENDING booking, seat এখনো কমেনি
POST /api/bookings/:id/pay → success: seat reserve + PAID   |   fail: FAILED (402)
```

**Booking এ seat কমানো হয় না কেন?** অনেক user booking বানায় কিন্তু pay করে না। তখন seat কমালে event "sold out" দেখাত, আর আসল ক্রেতা কিনতে পারত না। তাই seat ধরা হয় শুধু টাকা পাওয়ার পর।

Booking বানানোতে একটা দ্রুত check আছে (`seatsLeft < quantity` হলে 409), কিন্তু সেটা শুধু ভালো message এর জন্য। আসল guarantee payment এ।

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

SQL এ প্রথম query টা হয়:

```sql
UPDATE "Event" SET "seatsSold" = "seatsSold" + 2
WHERE id = $1 AND "seatsSold" <= $2;   -- $2 = totalSeats - quantity
```

Check আর update **একটা statement এ**। Postgres row টা update করার সময় lock করে, তাই দুইটা request একসাথে আসলে:

```text
Event: 3 seat, seatsSold = 1। A আর B দুইজনই 2 টা চায় (seatsSold <= 1 হতে হবে)
  A: UPDATE ... WHERE seatsSold <= 1 → 1 row, seatsSold = 3
  B: A এর commit এর জন্য অপেক্ষা → আবার check: 3 <= 1? না → 0 row → 409
```

`count === 0` মানে শর্ত মেলেনি, তাই throw, আর `$transaction` rollback করে।

## EventHive এর সাথে তুলনা

| | EventHive | Dream Craft |
| --- | --- | --- |
| পদ্ধতি | `SELECT ... FOR UPDATE`, তারপর JS এ check, তারপর `UPDATE` | একটা `UPDATE ... WHERE শর্ত` |
| Query | 3 টা | 1 টা |
| Lock ধরে রাখে | Transaction শেষ পর্যন্ত | শুধু ওই statement |
| কখন ভালো | Check এ অনেক logic, JS লাগে | Check টা একটা সহজ শর্ত |

Prisma তে `FOR UPDATE` এর সরাসরি API নেই (লাগলে `$queryRaw`)। কিন্তু এখানে শর্তটা সহজ, তাই conditional update আরও ছোট আর দ্রুত। একে **optimistic** style ও বলা যায়: lock আগে না নিয়ে, শর্ত মিললে তবেই লেখো।

## দুইবার pay (idempotency)

```ts
where: { id, status: { in: ["PENDING", "FAILED"] } }
```

User দুইবার "Pay" চাপল, বা gateway callback দুইবার এলো। প্রথমটা PAID বানায়, দ্বিতীয়টা `count 0` পায় → 409, আর seat দুইবার কমে না (পুরো transaction rollback)। FAILED থেকে আবার try করা যায়, PAID থেকে না।

## Status code

- **402 Payment Required**: card decline। Booking FAILED হয়, আবার try করা যায়।
- **409 Conflict**: seat শেষ, বা already paid। Request ঠিক, কিন্তু server এর বর্তমান অবস্থার সাথে মেলে না।
- Paid booking online এ cancel হয় না (400), শুধু PENDING/FAILED cancel হয়।

## আসল gateway লাগালে

`POST /:id/pay` এর body টা SSLCommerz/bKash/Stripe এর success callback দিয়ে বদলাতে হবে। Transaction এর ভিতরের reservation logic একই থাকবে। Callback এ gateway এর signature verify করতে হবে, নয়তো কেউ নিজেই "success" পাঠিয়ে দেবে।
