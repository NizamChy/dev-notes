---
title: "Interview talking points"
summary: "Panch ta concept explain korar jonno point, script na."
---

> Script mukhosto kore pora jabe na. Niche shudhu **point** deya ache. Bujhe nijer bhashay bolo, ar bolar shomoy project er code screen e dekhale aro bhalo hoy.

## Q1. JWT authentication flow

- Login → bcrypt.compare → `jwt.sign({id, role}, secret, {expiresIn})` → client token rakhe
- Gothon: header.payload.signature; signature = HMAC(secret)
- Stateless: server e session nai, token nijei proman
- Middleware: header theke token (Bearer ba bare) → `jwt.verify` (signature + exp) → `req.user` → next
- Fail hole 401. Payload encrypted na, tai gopon data rakha jabe na. Secret env e thake.

## Q2. Role-based authorization

- `auth(...roles)` higher-order middleware; route e `auth("organizer")`
- Role ashe verified token theke, tai client bodlate parbe na
- 401 (ke jani na) vs 403 (jani, kintu onumoti nai)
- Role check middleware e, ownership check service e (404 → 403 order)
- Extra rule: organizer nijer event book korte parbe na (service e 403)

## Q3. SQL injection & parameterized queries

- String concat e user input SQL code hoye jay; `' OR '1'='1` udahoron
- `$1` diye query text ar value alada jay; DB value ke kokhono code hishebe pore na
- Dynamic PATCH: column whitelist + value parameter
- LIKE wildcard escape, ar DB constraint diye extra surokkha

## Q4. Connection pooling

- Notun connection e TCP + SSL + auth lage, tai slow
- Pool connection khola rakhe ar reuse kore; `max: 10` diye DB limit protect kore
- `pool.query` auto acquire/release kore; transaction e `pool.connect()` + `finally release()`
- Release na korle leak hoy, pool khali hoye jay, request atke thake

## Q5. Centralized error handling

- 4 parameter middleware, shob route er sheshe
- `AppError(statusCode, message)` je kono layer theke throw kora jay
- Express 5 sync throw ar async rejection duitai nije forward kore, tai try/catch ba catchAsync lage na
- AppError / ZodError / JSON parse / pg error code (23505 → 409) alada kore handle hoy
- Ek format e response, ar stack trace leak hoy na

> **Suggestion:** Q1 (JWT) ar Q3 (SQL injection) er code ei project e shobcheye porishkar dekhano jay (`auth.middleware.ts`, `event.repository.ts` er update function).
