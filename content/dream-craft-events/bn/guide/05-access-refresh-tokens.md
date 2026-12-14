---
title: "Access token, refresh token, rotation"
summary: "15 minute এর JWT, 7 দিনের opaque refresh token, httpOnly cookie, আর চুরি করা token ধরার উপায়।"
---

EventHive এ একটা JWT ছিল, client নিজেই রাখত। এখানে দুইটা token, দুইটাই httpOnly cookie তে।

| | Access token | Refresh token |
| --- | --- | --- |
| কী | JWT (HS256) | 48 byte random string |
| মেয়াদ | 15 minute | 7 দিন |
| DB তে | না (stateless) | Hash টা আছে |
| কাজ | প্রতিটা request এ "আমি কে" প্রমাণ | নতুন access token নেওয়া |

**দুইটা কেন?** JWT একবার দিলে মেয়াদ শেষ হওয়ার আগে বাতিল করা কঠিন। তাই মেয়াদ ছোট (15 min)। কিন্তু user কে প্রতি 15 minute এ login করানো যায় না, তাই লম্বা মেয়াদি refresh token, যা DB তে থাকে আর যে কোনো সময় revoke করা যায়।

## Login → cookie

```ts
async function startSession(res: Response, userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: publicUserSelect });
  const accessToken = signAccessToken(toAccessPayload(user));   // { sub, role, email, name }
  const refresh = await issueRefreshToken(user.id);
  setAuthCookies(res, accessToken, refresh.token, refresh.expiresAt);
  return { user, accessToken };
}

const baseCookie = { httpOnly: true, secure: env.COOKIE_SECURE, sameSite: "lax", path: "/" };
```

- **httpOnly**: JavaScript (`document.cookie`) পড়তে পারে না। XSS হলেও token চুরি করা যায় না। localStorage এ রাখলে সেটা যেত।
- **secure**: শুধু HTTPS এ পাঠায়।
- **sameSite: "lax"**: অন্য site থেকে POST এ cookie যায় না, তাই CSRF অনেক কমে।

## Refresh token DB তে hash হয়ে থাকে

```ts
function hashRefreshToken(token: string) {
  return createHmac("sha256", env.JWT_REFRESH_SECRET).update(token).digest("hex");
}

export async function issueRefreshToken(userId: string) {
  const token = randomBytes(48).toString("base64url");
  await prisma.refreshToken.create({ data: { tokenHash: hashRefreshToken(token), userId, expiresAt } });
  return { token, expiresAt };
}
```

Password এর মতো: DB leak হলেও hash দিয়ে login করা যায় না। bcrypt না কেন? Token টা already 48 byte random, brute-force অসম্ভব। তাই দ্রুত HMAC ই যথেষ্ট, আর `tokenHash @unique` দিয়ে সরাসরি খোঁজা যায়।

## Rotation আর reuse detection

```ts
export async function rotateRefreshToken(token: string) {
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hashRefreshToken(token) }, include: { user: true } });
  if (!stored) return null;

  if (stored.revokedAt) {
    // বাতিল token আবার এসেছে → কেউ চুরি করেছে। এই user এর সব session বন্ধ।
    await prisma.refreshToken.updateMany({ where: { userId: stored.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    return null;
  }
  if (stored.expiresAt < new Date() || !stored.user.isActive) return null;

  const consumed = await prisma.refreshToken.updateMany({
    where: { id: stored.id, revokedAt: null },      // শুধু একজনই "খেতে" পারবে
    data: { revokedAt: new Date() },
  });
  if (consumed.count === 0) return null;

  return { user: stored.user, refresh: await issueRefreshToken(stored.userId) };
}
```

```text
আসল user: R1 দিয়ে refresh → R1 বাতিল, R2 পেল
চোর:      চুরি করা R1 দিয়ে refresh → R1 already revoked!
           → user এর সব token বাতিল → চোর আর আসল user দুইজনই logout
           → আসল user password দিয়ে আবার login করে, চোর আর পারে না
```

`updateMany` এর `where: { revokedAt: null }` একটা atomic check। দুইটা tab একসাথে একই token পাঠালে একটা পাবে `count 1`, আরেকটা `count 0`। Section 7 এ seat reserve করতে একই trick use হয়।

## Logout আর password change

```ts
// logout: শুধু এই device এর refresh token revoke + cookie clear
// password change: নতুন hash + এই user এর সব refresh token revoke (অন্য সব device logout)
await prisma.$transaction([
  prisma.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(newPassword) } }),
  prisma.refreshToken.updateMany({ where: { userId: me.id, revokedAt: null }, data: { revokedAt: new Date() } }),
]);
```

## Rate limit

```ts
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: env.NODE_ENV === "production" ? 20 : 200 });
router.post("/login", authLimiter, ...);
```

এক IP থেকে 15 minute এ 20 বার login try। Password অনুমান করে দেখা (brute-force) ধীর হয়ে যায়। `app.set("trust proxy", 1)` দরকার, নয়তো Vercel এর proxy এর IP দিয়ে সবাই একই limit এ পড়ত।
