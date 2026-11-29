---
title: "Interview talking points"
summary: "Points for explaining five concepts, not a script."
---

> Don't memorize a script and recite it. Below are only **points**. Understand them and say them in your own words, and it's even better if you show the project code on screen while you talk.

## Q1. JWT authentication flow

- Login → bcrypt.compare → `jwt.sign({id, role}, secret, {expiresIn})` → the client stores the token
- Structure: header.payload.signature; signature = HMAC(secret)
- Stateless: no session on the server, the token itself is the proof
- Middleware: token from the header (Bearer or bare) → `jwt.verify` (signature + exp) → `req.user` → next
- 401 on failure. The payload is not encrypted, so no secret data goes in it. The secret lives in env.

## Q2. Role-based authorization

- `auth(...roles)` higher-order middleware; `auth("organizer")` on the route
- The role comes from the verified token, so the client can't change it
- 401 (I don't know you) vs 403 (I know you, but you're not allowed)
- Role check in middleware, ownership check in the service (404 → 403 order)
- Extra rule: an organizer can't book their own event (403 in the service)

## Q3. SQL injection & parameterized queries

- With string concat, user input becomes SQL code; `' OR '1'='1` example
- With `$1`, the query text and values travel separately; the DB never reads a value as code
- Dynamic PATCH: column whitelist + value parameters
- Escaping LIKE wildcards, plus DB constraints as extra protection

## Q4. Connection pooling

- A new connection needs TCP + SSL + auth, so it's slow
- The pool keeps connections open and reuses them; `max: 10` protects the DB limit
- `pool.query` acquires/releases automatically; a transaction uses `pool.connect()` + `finally release()`
- Without release you get a leak: the pool runs dry and requests hang

## Q5. Centralized error handling

- 4-parameter middleware, after all routes
- `AppError(statusCode, message)` can be thrown from any layer
- Express 5 forwards both sync throws and async rejections by itself, so no try/catch or catchAsync is needed
- AppError / ZodError / JSON parse / pg error codes (23505 → 409) are handled separately
- One response format, and no stack trace leaks

> **Suggestion:** Q1 (JWT) and Q3 (SQL injection) have the clearest code to show in this project (`auth.middleware.ts`, the update function in `event.repository.ts`).
