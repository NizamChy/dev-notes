---
title: "Booking ar payment: oversell hobe na"
summary: "Booking e seat dhore rakha hoy na, payment e hoy. Lock chara atomic conditional update, ar EventHive er FOR UPDATE er shathe tulona."
---

## Duita dhap

```text
POST /api/bookings         → PENDING booking, seat ekhono komeni
POST /api/bookings/:id/pay → success: seat reserve + PAID   |   fail: FAILED (402)
```

**Booking e seat komano hoy na keno?** Onek user booking banay kintu pay kore na. Tokhon seat komale event "sold out" dekhato, ar asol kreta kinte parto na. Tai seat dhora hoy shudhu taka pawar por.

Booking banano te ekta druto check ache (`seatsLeft < quantity` hole 409), kintu seta shudhu bhalo message er jonno. Asol guarantee payment e.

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

SQL e prothom query ta hoy:

```sql
UPDATE "Event" SET "seatsSold" = "seatsSold" + 2
WHERE id = $1 AND "seatsSold" <= $2;   -- $2 = totalSeats - quantity
```

Check ar update **ekta statement e**. Postgres row ta update korar shomoy lock kore, tai duita request eksathe ashle:

```text
Event: 3 seat, seatsSold = 1. A ar B duijon e 2 ta chay (seatsSold <= 1 hote hobe)
  A: UPDATE ... WHERE seatsSold <= 1 → 1 row, seatsSold = 3
  B: A er commit er jonno opekkha → abar check: 3 <= 1? na → 0 row → 409
```

`count === 0` mane shorto mileni, tai throw, ar `$transaction` rollback kore.

## EventHive er shathe tulona

| | EventHive | Dream Craft |
| --- | --- | --- |
| Poddhoti | `SELECT ... FOR UPDATE`, tarpor JS e check, tarpor `UPDATE` | Ekta `UPDATE ... WHERE shorto` |
| Query | 3 ta | 1 ta |
| Lock dhore rakhe | Transaction shesh porjonto | Shudhu oi statement |
| Kokhon bhalo | Check e onek logic, JS lage | Check ta ekta shohoj shorto |

Prisma te `FOR UPDATE` er shorashori API nai (lagle `$queryRaw`). Kintu ekhane shorto ta shohoj, tai conditional update aro chhoto ar druto. Eke **optimistic** style o bola jay: lock age na niye, shorto mille tobei likho.

## Duibar pay (idempotency)

```ts
where: { id, status: { in: ["PENDING", "FAILED"] } }
```

User duibar "Pay" chaplo, ba gateway callback duibar elo. Prothom ta PAID banay, dwitiyo ta `count 0` pay → 409, ar seat duibar kome na (puro transaction rollback). FAILED theke abar try kora jay, PAID theke na.

## Status code

- **402 Payment Required**: card decline. Booking FAILED hoy, abar try kora jay.
- **409 Conflict**: seat shesh, ba already paid. Request thik, kintu server er bortoman obosthar shathe mile na.
- Paid booking online e cancel hoy na (400), shudhu PENDING/FAILED cancel hoy.

## Asol gateway lagale

`POST /:id/pay` er body ta SSLCommerz/bKash/Stripe er success callback diye bodlate hobe. Transaction er bhitorer reservation logic eki thakbe. Callback e gateway er signature verify korte hobe, noyto keu nijei "success" pathiye dibe.
