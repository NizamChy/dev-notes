---
title: "Big picture: how a request flows"
summary: "Which layers a request passes through, from the client to the database."
---

Say the client sends `POST /api/v1/bookings`. The request follows the path shown below:

```text
Client (Postman / frontend)
   │
   ▼
app.ts ── cors() ── express.json()   ← parses the JSON body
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
booking.controller.ts  ← takes data from req, sends the response
   │
   ▼
booking.service.ts     ← business rules (404 / 403 / 400), transaction
   │
   ▼
booking.repository.ts  ← SQL queries only
   │
   ▼
pg Pool  →  PostgreSQL (Neon)

An error thrown anywhere  ─────────►  error.middleware.ts  →  { success:false, message, errors? }
```

> **Line to remember:** the route decides *which* function runs, the controller is the bridge between HTTP and the service, the service checks the *rules* (business rules), and the repository *talks* to the database.
