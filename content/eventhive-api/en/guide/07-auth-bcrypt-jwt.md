---
title: "Auth: signup, login, bcrypt, JWT"
summary: "Password hashing, protecting against user enumeration, and how a JWT is built."
---

## Signup (auth.service.ts)

```ts
const existing = await authRepository.findByEmail(input.email);
if (existing) throw new AppError(409, "Email is already registered");
const hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS); // 10
return authRepository.create({ ..., password: hashedPassword, role: input.role });
```

- **bcrypt** makes a one-way hash of the password, so you can't reverse it to get the real password. Each hash has a random **salt**, so the same password gives a different hash every time (rainbow table attacks don't work).
- **Salt rounds 10** means 2^10 rounds of hashing. This makes hashing slow on purpose and makes brute-force hard. The spec says to keep it between 8 and 12.
- The repository returns `RETURNING id, name, email, role, created_at, updated_at`, so the password never goes into a response.
- Even with the email check, if two people register with the same email at the same moment, the DB's UNIQUE constraint raises a `23505` error. errorHandler turns it into 409, so the race condition is handled too.

## Login

```ts
const user = await authRepository.findByEmail(input.email);
const passwordMatches = user ? await bcrypt.compare(input.password, user.password) : false;
if (!user || !passwordMatches) throw new AppError(401, "Invalid email or password");
const token = signToken({ id: user.id, role: user.role });
```

**Why the same message in both cases?** If you give different messages for "email not found" and "wrong password", an attacker can tell which emails are registered. This is called **user enumeration**, and using the same message stops it.

## JWT (utils/jwt.ts)

```ts
jwt.sign({ id, role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });  // "7d"
jwt.verify(token, env.jwtSecret); // checks signature + expiry, throws if wrong
```

> **How a JWT is built:** `header.payload.signature`, three Base64URL parts. The payload holds `{id, role, iat, exp}`. Signature = HMAC-SHA256(header+payload, **JWT_SECRET**). If someone changes the payload (for example, sets role to "organizer"), the signature no longer matches, so `verify` fails. The server stores no session, so this is **stateless**. On every request, the token itself proves who the user is.

> **Careful:** The payload is **not encrypted**, only signed. Anyone can decode and read it. So never put a password or anything secret in it. We only store the id and role.
