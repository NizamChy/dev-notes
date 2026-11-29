---
title: "Interview talking points"
summary: "পাঁচটা concept explain করার জন্য point, script না।"
---

> Script মুখস্থ করে পড়া যাবে না। নিচে শুধু **point** দেওয়া আছে। বুঝে নিজের ভাষায় বলো, আর বলার সময় project এর code screen এ দেখালে আরও ভালো হয়।

## Q1. JWT authentication এর flow

- Login → bcrypt.compare → `jwt.sign({id, role}, secret, {expiresIn})` → client token রাখে
- গঠন: header.payload.signature; signature = HMAC(secret)
- Stateless: server এ session নেই, token নিজেই প্রমাণ
- Middleware: header থেকে token (Bearer বা bare) → `jwt.verify` (signature + exp) → `req.user` → next
- Fail হলে 401। Payload encrypted না, তাই গোপন data রাখা যাবে না। Secret env এ থাকে।

## Q2. Role-based authorization

- `auth(...roles)` হলো higher-order middleware; route এ `auth("organizer")`
- Role আসে verified token থেকে, তাই client বদলাতে পারবে না
- 401 (কে জানি না) বনাম 403 (জানি, কিন্তু অনুমতি নেই)
- Role check middleware এ, ownership check service এ (404 → 403 order)
- বাড়তি নিয়ম: organizer নিজের event book করতে পারবে না (service এ 403)

## Q3. SQL injection ও parameterized queries

- String concat করলে user input SQL code হয়ে যায়; `' OR '1'='1` উদাহরণ
- `$1` দিয়ে query text আর value আলাদা যায়; DB value কে কখনো code হিসেবে পড়ে না
- Dynamic PATCH: column whitelist + value parameter
- LIKE wildcard escape, আর DB constraint দিয়ে বাড়তি সুরক্ষা

## Q4. Connection pooling

- নতুন connection এ TCP + SSL + auth লাগে, তাই ধীর
- Pool connection খোলা রাখে আর reuse করে; `max: 10` দিয়ে DB limit রক্ষা করে
- `pool.query` নিজেই acquire/release করে; transaction এ `pool.connect()` + `finally release()`
- Release না করলে leak হয়, pool খালি হয়ে যায়, request আটকে থাকে

## Q5. Centralized error handling

- 4 parameter এর middleware, সব route এর শেষে
- `AppError(statusCode, message)` যেকোনো layer থেকে throw করা যায়
- Express 5 sync throw আর async rejection দুইটাই নিজে forward করে, তাই try/catch বা catchAsync লাগে না
- AppError / ZodError / JSON parse / pg error code (23505 → 409) আলাদা করে handle হয়
- এক format এ response, আর stack trace leak হয় না

> **পরামর্শ:** Q1 (JWT) আর Q3 (SQL injection) এর code এই project এ সবচেয়ে পরিষ্কারভাবে দেখানো যায় (`auth.middleware.ts`, `event.repository.ts` এর update function)।
