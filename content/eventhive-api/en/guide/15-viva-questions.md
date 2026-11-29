---
title: "What they might ask in the viva"
summary: "15 likely questions and the key points of each answer. You can practice them with the flashcards."
---

| Question | Key points of the answer |
| --- | --- |
| Why is price a string, not a number? | NUMERIC(10,2) is an exact decimal; pg returns a string to avoid losing precision; the spec also wants "1500.00" |
| Why take organizer_id from the token instead of the body? | The client can change the body; the token is signed, so it can be trusted. Zod strips unknown keys. |
| What if two people book the last seat at the same time? | Transaction + `SELECT ... FOR UPDATE`; the second one waits, then gets 400 |
| How does updated_at get updated? | BEFORE UPDATE trigger `set_updated_at()` |
| Why can't you delete an event with confirmed bookings? | To keep booking history; the service checks with `EXISTS` first → 400 |
| What happens to cancelled bookings when the event is deleted? | They're removed through FK `ON DELETE CASCADE` |
| Why both validation and DB constraints? | Validation gives good error messages; constraints are the last line of protection (defense in depth) |
| 2 signups with the same email at once? | UNIQUE constraint → 23505 → errorHandler 409 |
| Why the same message on login? | To prevent user enumeration |
| Async errors in Express 5? | A rejected promise goes to `next(err)` automatically |
| What if you send a bad :id (abc)? | `idParamSchema` → 400, no query reaches the DB |
| What if the token expires? | `jwt.verify` throws TokenExpiredError → catch → 401 |
| Why a repository layer? | SQL stays in one place, the service is DB-agnostic, and changes and tests get easier |
| Why multiply the price in SQL instead of JS? | To avoid float rounding errors (the 0.1+0.2 problem) |
| Why max 10 in the pool? | Serverless can run many instances; it protects the DB's connection limit |
