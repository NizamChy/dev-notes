---
title: "Auth: signup, login, bcrypt, JWT"
summary: "Password hashing, user enumeration theke bachano, ar JWT er gothon."
---

## Signup (auth.service.ts)

```ts
const existing = await authRepository.findByEmail(input.email);
if (existing) throw new AppError(409, "Email is already registered");
const hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS); // 10
return authRepository.create({ ..., password: hashedPassword, role: input.role });
```

- **bcrypt** password ke one-way hash kore, mane ulta kore asol password ber kora jay na. Prottek hash e random **salt** thake, tai ek password er hash o protibar alada hoy (rainbow table attack kaj kore na).
- **Salt rounds 10** mane 2^10 bar hashing. Ete hash ichchha kore slow hoy, ar brute-force koshto hoy. Spec e 8 theke 12 er moddhe rakhte bola ache.
- Repository `RETURNING id, name, email, role, created_at, updated_at` dey, tai password kokhono response e jay na.
- Email check er poro dui jon eki shomoy eki email e register korle DB er UNIQUE constraint `23505` error dey. errorHandler seta 409 banay, tai race condition o handle hoy.

## Login

```ts
const user = await authRepository.findByEmail(input.email);
const passwordMatches = user ? await bcrypt.compare(input.password, user.password) : false;
if (!user || !passwordMatches) throw new AppError(401, "Invalid email or password");
const token = signToken({ id: user.id, role: user.role });
```

**Duita case e eki message keno?** "Email nai" ar "password bhul" alada message dile attacker bujhte parbe kon email registered. Eke bole **user enumeration**, ar eki message dile eta bondho hoy.

## JWT (utils/jwt.ts)

```ts
jwt.sign({ id, role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });  // "7d"
jwt.verify(token, env.jwtSecret); // signature + expiry check, bhul hole throw
```

> **JWT er gothon:** `header.payload.signature`, tin ta Base64URL ongsho. Payload e ache `{id, role, iat, exp}`. Signature = HMAC-SHA256(header+payload, **JWT_SECRET**). Keu payload bodlale (jemon role "organizer" kore dile) signature ar mele na, tai `verify` fail kore. Server kono session store kore na, tai eta **stateless**. Prottek request e token nijei proman kore user ke.

> **Shabdhan:** Payload **encrypted na**, shudhu signed. Je keu decode kore porte pare. Tai tate password ba gopon kichu rakha jabe na. Amra shudhu id ar role rakhi.
