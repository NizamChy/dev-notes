---
title: "Auth: access JWT + rotating refresh token"
summary: "15 মিনিটের JWT, 30 দিনের opaque refresh token hash হিসেবে রাখা, reuse detection সহ rotation, দুইটাই httpOnly cookie তে।"
---

দুইটা token, দুইটা কাজ:

| Token | রূপ | আয়ু | Server এ রাখা? |
| --- | --- | --- | --- |
| Access (`bs_at`) | JWT, HS256 | 15 min (`ACCESS_TOKEN_TTL_SECONDS`) | না, signature দিয়ে verify |
| Refresh (`bs_rt`) | Random 48 byte, base64url | 30 দিন (`REFRESH_TOKEN_TTL_DAYS`) | শুধু SHA-256 hash, `sessions` এ |

## Access token sign করা

```ts
// apps/api/src/lib/tokens.ts
export function signAccessToken(payload: AccessPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    algorithm: "HS256",
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
    issuer: "buddy-script-api",
    audience: "buddy-script-web",
  });
}
```

Payload শুধু `{ sub: userId, role }`। Verify করার সময় `algorithms: ["HS256"]`, issuer আর audience fix করা, তাই অন্য app এর token বা `alg: none` token reject হয়। `env.ts` secret কে কমপক্ষে 32 character হতে বলে।

## Cookie

```ts
// apps/api/src/lib/tokens.ts
const baseCookie = {
  httpOnly: true,
  secure: env.isProd,
  // The web app proxies /api to this server, so cookies are first-party: Lax is enough
  // and blocks cross-site POSTs from carrying them.
  sameSite: "lax" as const,
  path: "/",
};
```

- `httpOnly`: JavaScript পড়তে পারে না, তাই XSS token চুরি করতে পারে না।
- "Remember me" off: refresh cookie তে `expires` নেই, তাই browser session শেষে মরে যায় (server এর expiry তবুও থাকে)।

## Login এর নিরাপত্তা

```ts
// apps/api/src/modules/auth/auth.service.ts
export async function verifyCredentials(email: string, password: string): Promise<User> {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !ok) throw unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
  return user;
}
```

- bcrypt, cost 12।
- Email না থাকলেও একটা dummy hash এর সাথে bcrypt compare চলে, তাই timing দেখে বোঝা যায় না কোন email আছে। দুই ক্ষেত্রেই একই generic message।
- Password policy (zod): 8-72 character, lowercase, uppercase, number। 72 কারণ bcrypt শুধু প্রথম 72 byte ব্যবহার করে।

## Reuse detection সহ rotation

প্রতিটা `/auth/refresh` দেওয়া token revoke করে আর **same family** তে নতুন token দেয়:

```ts
// apps/api/src/modules/auth/auth.service.ts
if (existing.revokedAt) {
  // Small grace window so two tabs refreshing simultaneously don't log the user out.
  const graceMs = 10_000;
  if (Date.now() - existing.revokedAt.getTime() > graceMs) {
    await prisma.session.updateMany({
      where: { familyId: existing.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  throw unauthorized("Session expired, please log in again", "SESSION_INVALID");
}
```

Idea: revoke হওয়া token কখনো আবার আসার কথা না। আসলে (10 sec পরে), কেউ copy করেছে, তাই **পুরো family** revoke, চোর আর user দুজনকেই আবার login করতে হবে।

Revoke টা নিজেই conditional update, তাই concurrent request এর মধ্যে শুধু একটা জেতে:

```ts
// apps/api/src/modules/auth/auth.service.ts
const { count } = await prisma.session.updateMany({
  where: { id: existing.id, revokedAt: null },
  data: { revokedAt: new Date() },
});
if (count === 0) throw unauthorized("Session expired, please log in again", "SESSION_INVALID");
```

Logout refresh token এর row revoke করে আর দুইটা cookie ই clear করে।
