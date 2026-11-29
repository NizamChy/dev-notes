---
title: "Big picture: ekta request kivabe chole"
summary: "Client theke database porjonto ekta request kon kon layer pere jay."
---

Dhoro client `POST /api/v1/bookings` pathalo. Request ta niche dekhano path dhore jay:

```text
Client (Postman / frontend)
   │
   ▼
app.ts ── cors() ── express.json()   ← body JSON parse hoy
   │
   ▼
routes/index.ts  ──  /bookings  →  booking.route.ts
   │
   ▼
auth("attendee","organizer")   ← token check (401) + role check (403)
   │
   ▼
validate({ body: createBookingSchema })   ← Zod (400)
   │
   ▼
booking.controller.ts  ← req theke data ney, response pathay
   │
   ▼
booking.service.ts     ← business rules (404 / 403 / 400), transaction
   │
   ▼
booking.repository.ts  ← shudhu SQL query
   │
   ▼
pg Pool  →  PostgreSQL (Neon)

Kothao error throw hole  ─────────►  error.middleware.ts  →  { success:false, message, errors? }
```

> **Mone rakhar line:** route thik kore *kon* function cholbe, controller HTTP ar service er moddhe bridge er kaj kore, service *niyom* (business rule) check kore, ar repository database er shathe *kotha* bole.
