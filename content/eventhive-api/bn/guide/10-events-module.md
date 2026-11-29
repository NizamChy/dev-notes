---
title: "Events module"
summary: "পাঁচটা endpoint এর middleware আর logic, response এ key এর order, আর seat update এর formula।"
---

| Endpoint | Middleware | Service logic |
| --- | --- | --- |
| POST /events | auth("organizer"), validate(body) | `organizer_id = req.user.id` (body থেকে কখনো না)। SQL এ `available_seats` = `$6`, মানে total_seats এর একই value। |
| GET /events | validate(query) | search থাকলে ILIKE, না থাকলে সব। `ORDER BY created_at DESC, id DESC` |
| GET /events/:id | validate(params) | event না থাকলে 404। Organizer কে আলাদা query তে এনে nested object বানায়। |
| PATCH /events/:id | auth("organizer"), validate(params+body) | Transaction: lock → 404 → 403 → seat হিসাব → update |
| DELETE /events/:id | auth("organizer"), validate(params) | Transaction: lock → 404 → 403 → confirmed booking থাকলে 400 → delete |

## Single event এ key এর order

```ts
const { created_at, updated_at, ...rest } = event;
return { ...rest, organizer, created_at, updated_at };
```

Spec এ `organizer` object টা `organizer_id` এর ঠিক পরে আর `created_at` এর আগে। Destructuring করে order টা হুবহু মেলানো হয়েছে, কারণ automated test response এর structure মিলিয়ে দেখে।

## Update এর seat formula

```ts
if (input.total_seats !== undefined) {
  const sold = await eventRepository.countSoldTickets(id, client);
  // SELECT COALESCE(SUM(tickets_booked),0)::int FROM bookings WHERE event_id=$1 AND status='confirmed'
  const availableSeats = input.total_seats - sold;
  if (availableSeats < 0) throw new AppError(400, `total_seats cannot be lower than the ${sold} tickets already sold...`);
  fields.available_seats = availableSeats;
}
```

> **উদাহরণ:** 50 seat এর event এ 10 টা বিক্রি হয়েছে। total_seats 60 করলে available = 60 − 10 = **50**। 9 করলে 9 − 10 = −1 → **400**। total_seats না পাঠালে available যেমন ছিল তেমনই থাকে। Price বদলালে আগের booking এর total_price বদলায় না, কারণ সেটা booking এর সময় হিসাব করে save করা হয়েছে।

- `COALESCE(..., 0)`: কোনো booking না থাকলে SUM NULL দেয়, COALESCE সেটাকে 0 বানায়।
- `::int`: pg তে SUM bigint দেয়, যেটা JS এ string হয়ে আসে। Cast করলে number পাই।
