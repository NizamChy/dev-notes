---
title: "Bookings module"
summary: "Booking rule er order, total_price SQL e hishab, JOIN theke nested object, ar cancel flow."
---

## Book tickets: niyom er order (spec onujayi)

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

## total_price DB te hishab

```sql
INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
VALUES ($1, $2, $3::int, $4::numeric * $3::int, 'confirmed')
```

JS e `1500.10 * 3` korle float er karone `4500.299999...` hote pare. Tai gun ta PostgreSQL er **NUMERIC** e kora hoy, ja exact. `::int` / `::numeric` cast lage, karon eki `$3` duijaygay use hocche ar Postgres er type jana dorkar (eta charai prothome 500 error eshechilo).

## My bookings: JOIN theke nested object

```sql
SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
       e.id AS event_id, e.title AS event_title, e.date AS event_date, e.location AS event_location
FROM bookings b JOIN events e ON e.id = b.event_id
WHERE b.attendee_id = $1
ORDER BY b.created_at DESC, b.id DESC
```

JOIN flat row dey, tarpor `rows.map(...)` diye `event: {id, title, date, location}` nested object banano hoy. Shudhu `req.user.id` er booking ashe, onner ta na.

## Cancel: order

```text
1. booking nai              → 404
2. attendee_id ≠ req.user   → 403
   (transaction: event lock → booking lock)
3. status already cancelled → 409
4. event date paar hoye geche → 400
5. status = 'cancelled' + available_seats += tickets_booked
```
