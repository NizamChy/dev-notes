---
title: "Events module"
summary: "Middleware and logic for the five endpoints, response key order, and the seat update formula."
---

| Endpoint | Middleware | Service logic |
| --- | --- | --- |
| POST /events | auth("organizer"), validate(body) | `organizer_id = req.user.id` (never from the body). In SQL, `available_seats` = `$6`, which is the same value as total_seats. |
| GET /events | validate(query) | ILIKE if there is a search term, otherwise everything. `ORDER BY created_at DESC, id DESC` |
| GET /events/:id | validate(params) | 404 if the event doesn't exist. Fetches the organizer in a separate query and builds a nested object. |
| PATCH /events/:id | auth("organizer"), validate(params+body) | Transaction: lock → 404 → 403 → seat math → update |
| DELETE /events/:id | auth("organizer"), validate(params) | Transaction: lock → 404 → 403 → 400 if there are confirmed bookings → delete |

## Key order for a single event

```ts
const { created_at, updated_at, ...rest } = event;
return { ...rest, organizer, created_at, updated_at };
```

In the spec, the `organizer` object comes right after `organizer_id` and before `created_at`. Destructuring makes the order match exactly, because the automated tests compare the response structure.

## The seat formula on update

```ts
if (input.total_seats !== undefined) {
  const sold = await eventRepository.countSoldTickets(id, client);
  // SELECT COALESCE(SUM(tickets_booked),0)::int FROM bookings WHERE event_id=$1 AND status='confirmed'
  const availableSeats = input.total_seats - sold;
  if (availableSeats < 0) throw new AppError(400, `total_seats cannot be lower than the ${sold} tickets already sold...`);
  fields.available_seats = availableSeats;
}
```

> **Example:** An event has 50 seats and 10 are sold. If you set total_seats to 60, available = 60 − 10 = **50**. If you set it to 9, 9 − 10 = −1 → **400**. If you don't send total_seats, available stays as it was. Changing the price doesn't change total_price on older bookings, because that was calculated and saved at booking time.

- `COALESCE(..., 0)`: if there are no bookings, SUM returns NULL, and COALESCE turns it into 0.
- `::int`: pg returns SUM as bigint, which arrives in JS as a string. The cast gives you a number.
