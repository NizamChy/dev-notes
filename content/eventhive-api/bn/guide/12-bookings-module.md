---
title: "Bookings module"
summary: "Booking rule এর order, total_price SQL এ হিসাব, JOIN থেকে nested object, আর cancel flow।"
---

## Ticket book করা: নিয়মের order (spec অনুযায়ী)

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

## total_price DB তে হিসাব

```sql
INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
VALUES ($1, $2, $3::int, $4::numeric * $3::int, 'confirmed')
```

JS এ `1500.10 * 3` করলে float এর কারণে `4500.299999...` হতে পারে। তাই গুণটা PostgreSQL এর **NUMERIC** এ করা হয়, যেটা exact। `::int` / `::numeric` cast লাগে, কারণ একই `$3` দুই জায়গায় ব্যবহার হচ্ছে আর Postgres এর type জানা দরকার (এটা ছাড়া প্রথমে 500 error এসেছিল)।

## My bookings: JOIN থেকে nested object

```sql
SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
       e.id AS event_id, e.title AS event_title, e.date AS event_date, e.location AS event_location
FROM bookings b JOIN events e ON e.id = b.event_id
WHERE b.attendee_id = $1
ORDER BY b.created_at DESC, b.id DESC
```

JOIN flat row দেয়, তারপর `rows.map(...)` দিয়ে `event: {id, title, date, location}` nested object বানানো হয়। শুধু `req.user.id` এর booking আসে, অন্যের টা না।

## Cancel: order

```text
1. booking নেই              → 404
2. attendee_id ≠ req.user   → 403
   (transaction: event lock → booking lock)
3. status আগেই cancelled → 409
4. event এর তারিখ পার হয়ে গেছে → 400
5. status = 'cancelled' + available_seats += tickets_booked
```
