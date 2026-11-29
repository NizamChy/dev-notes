---
title: "বড় ছবি: একটা request কীভাবে চলে"
summary: "Client থেকে database পর্যন্ত একটা request কোন কোন layer পার হয়।"
---

ধরো client `POST /api/v1/bookings` পাঠাল। Request টা নিচে দেখানো পথ ধরে যায়:

```text
Client (Postman / frontend)
   │
   ▼
app.ts ── cors() ── express.json()   ← body JSON parse হয়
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
booking.controller.ts  ← req থেকে data নেয়, response পাঠায়
   │
   ▼
booking.service.ts     ← business rules (404 / 403 / 400), transaction
   │
   ▼
booking.repository.ts  ← শুধু SQL query
   │
   ▼
pg Pool  →  PostgreSQL (Neon)

কোথাও error throw হলে  ─────────►  error.middleware.ts  →  { success:false, message, errors? }
```

> **মনে রাখার লাইন:** route ঠিক করে *কোন* function চলবে, controller HTTP আর service এর মধ্যে সেতুর কাজ করে, service *নিয়ম* (business rule) check করে, আর repository database এর সাথে *কথা* বলে।
