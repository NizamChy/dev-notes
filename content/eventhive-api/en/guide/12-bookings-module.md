---
title: "Bookings module"
summary: "The order of booking rules, calculating total_price in SQL, nested objects from a JOIN, and the cancel flow."
---

## Book tickets: order of rules (as the spec says)

```ts
const event = await eventRepository.findByIdForUpdate(input.event_id, client);
if (!event) throw new AppError(404, "Event not found");                          // 1
if (event.organizer_id === userId) throw new AppError(403, "...own events");      // 2
if (new Date(event.date).getTime() <= Date.now()) throw new AppError(400, "...already taken place"); // 3
if (event.available_seats < input.tickets_booked)
  throw new AppError(400, "Insufficient available seats for this event");         // 4
await bookingRepository.adjustAvailableSeats(event.id, -input.tickets_booked, client); // 6
return bookingRepository.create({ ..., unit_price: event.price }, client);        // 5
```

## Calculating total_price in the DB

```sql
INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
VALUES ($1, $2, $3::int, $4::numeric * $3::int, 'confirmed')
```

In JS, `1500.10 * 3` can give `4500.299999...` because of floats. So the multiplication happens in PostgreSQL's **NUMERIC** type, which is exact. The `::int` / `::numeric` casts are needed because the same `$3` is used in two places and Postgres needs to know its type (without them, the first try returned a 500 error).

## My bookings: nested object from a JOIN

```sql
SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
       e.id AS event_id, e.title AS event_title, e.date AS event_date, e.location AS event_location
FROM bookings b JOIN events e ON e.id = b.event_id
WHERE b.attendee_id = $1
ORDER BY b.created_at DESC, b.id DESC
```

The JOIN returns flat rows, then `rows.map(...)` builds the nested `event: {id, title, date, location}` object. Only the bookings of `req.user.id` come back, not anyone else's.

## Cancel: order

```text
1. booking doesn't exist    → 404
2. attendee_id ≠ req.user   → 403
   (transaction: lock event → lock booking)
3. status already cancelled → 409
4. event date has passed    → 400
5. status = 'cancelled' + available_seats += tickets_booked
```
