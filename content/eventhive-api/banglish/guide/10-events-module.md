---
title: "Events module"
summary: "Five endpoint er middleware ar logic, response key order, ar seat update er formula."
---

| Endpoint | Middleware | Service logic |
| --- | --- | --- |
| POST /events | auth("organizer"), validate(body) | `organizer_id = req.user.id` (body theke kokhono na). SQL e `available_seats` = `$6`, mane total_seats er eki value. |
| GET /events | validate(query) | search thakle ILIKE, na thakle shob. `ORDER BY created_at DESC, id DESC` |
| GET /events/:id | validate(params) | event nai hole 404. Organizer alada query te ene nested object banay. |
| PATCH /events/:id | auth("organizer"), validate(params+body) | Transaction: lock → 404 → 403 → seat hishab → update |
| DELETE /events/:id | auth("organizer"), validate(params) | Transaction: lock → 404 → 403 → confirmed booking thakle 400 → delete |

## Single event e key er order

```ts
const { created_at, updated_at, ...rest } = event;
return { ...rest, organizer, created_at, updated_at };
```

Spec e `organizer` object ta `organizer_id` er thik pore ar `created_at` er age. Destructuring kore order ta hubohu milano hoyeche, karon automated test response er structure milay.

## Update er seat formula

```ts
if (input.total_seats !== undefined) {
  const sold = await eventRepository.countSoldTickets(id, client);
  // SELECT COALESCE(SUM(tickets_booked),0)::int FROM bookings WHERE event_id=$1 AND status='confirmed'
  const availableSeats = input.total_seats - sold;
  if (availableSeats < 0) throw new AppError(400, `total_seats cannot be lower than the ${sold} tickets already sold...`);
  fields.available_seats = availableSeats;
}
```

> **Udahoron:** 50 seat er event e 10 ta bikri hoyeche. total_seats 60 korle available = 60 − 10 = **50**. 9 korle 9 − 10 = −1 → **400**. total_seats na pathale available jemon chilo temon thake. Price bodlale ager booking er total_price bodlay na, karon seta booking er shomoy hishab kore save kora hoyeche.

- `COALESCE(..., 0)`: kono booking na thakle SUM NULL dey, COALESCE oita 0 banay.
- `::int`: pg SUM bigint dey, ja JS e string hoye ashe. Cast korle number pai.
