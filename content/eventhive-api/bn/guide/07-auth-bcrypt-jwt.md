---
title: "Auth: signup, login, bcrypt, JWT"
summary: "Password hashing, user enumeration থেকে বাঁচা, আর JWT এর গঠন।"
---

## Signup (auth.service.ts)

```ts
const existing = await authRepository.findByEmail(input.email);
if (existing) throw new AppError(409, "Email is already registered");
const hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS); // 10
return authRepository.create({ ..., password: hashedPassword, role: input.role });
```

- **bcrypt** password কে one-way hash করে, মানে উল্টো করে আসল password বের করা যায় না। প্রতিটা hash এ random **salt** থাকে, তাই একই password এর hash ও প্রতিবার আলাদা হয় (rainbow table attack কাজ করে না)।
- **Salt rounds 10** মানে 2^10 বার hashing। এতে hash ইচ্ছা করেই ধীর হয়, আর brute-force কঠিন হয়। Spec এ 8 থেকে 12 এর মধ্যে রাখতে বলা আছে।
- Repository `RETURNING id, name, email, role, created_at, updated_at` দেয়, তাই password কখনো response এ যায় না।
- Email check এর পরও দুইজন একই সময়ে একই email এ register করলে DB এর UNIQUE constraint `23505` error দেয়। errorHandler সেটাকে 409 বানায়, তাই race condition ও handle হয়।

## Login

```ts
const user = await authRepository.findByEmail(input.email);
const passwordMatches = user ? await bcrypt.compare(input.password, user.password) : false;
if (!user || !passwordMatches) throw new AppError(401, "Invalid email or password");
const token = signToken({ id: user.id, role: user.role });
```

**দুইটা case এ একই message কেন?** "Email নেই" আর "password ভুল" আলাদা message দিলে attacker বুঝতে পারবে কোন email registered। একে বলে **user enumeration**, আর একই message দিলে এটা বন্ধ হয়।

## JWT (utils/jwt.ts)

```ts
jwt.sign({ id, role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });  // "7d"
jwt.verify(token, env.jwtSecret); // signature + expiry check, ভুল হলে throw
```

> **JWT এর গঠন:** `header.payload.signature`, তিনটা Base64URL অংশ। Payload এ আছে `{id, role, iat, exp}`। Signature = HMAC-SHA256(header+payload, **JWT_SECRET**)। কেউ payload বদলালে (যেমন role "organizer" করে দিলে) signature আর মেলে না, তাই `verify` fail করে। Server কোনো session store করে না, তাই এটা **stateless**। প্রতিটা request এ token নিজেই user কে প্রমাণ করে।

> **সাবধান:** Payload **encrypted না**, শুধু signed। যে কেউ decode করে পড়তে পারে। তাই এতে password বা গোপন কিছু রাখা যাবে না। আমরা শুধু id আর role রাখি।
