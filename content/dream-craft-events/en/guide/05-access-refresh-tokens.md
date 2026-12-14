---
title: "Access token, refresh token, rotation"
summary: "A 15-minute JWT, a 7-day opaque refresh token, httpOnly cookies, and how to catch a stolen token."
---

EventHive had one JWT, and the client kept it. Here there are two tokens, both in httpOnly cookies.

| | Access token | Refresh token |
| --- | --- | --- |
| What | JWT (HS256) | 48-byte random string |
| Lifetime | 15 minutes | 7 days |
| In the DB | No (stateless) | Its hash is |
| Job | Proves "who I am" on every request | Gets a new access token |

**Why two?** Once a JWT is issued, it's hard to cancel it before it expires. So its lifetime is short (15 min). But you can't make the user log in every 15 minutes, so there is a long-lived refresh token, which lives in the DB and can be revoked at any time.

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

- **httpOnly**: JavaScript (`document.cookie`) can't read it. Even with XSS, the token can't be stolen. In localStorage it could be.
- **secure**: only sent over HTTPS.
- **sameSite: "lax"**: the cookie isn't sent on a POST from another site, so CSRF is greatly reduced.

## The refresh token is stored as a hash in the DB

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

Same as a password: even if the DB leaks, you can't log in with the hash. Why not bcrypt? The token is already 48 random bytes, so brute-force is impossible. A fast HMAC is enough, and with `tokenHash @unique` it can be looked up directly.

## Rotation and reuse detection

```ts
export async function rotateRefreshToken(token: string) {
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hashRefreshToken(token) }, include: { user: true } });
  if (!stored) return null;

  if (stored.revokedAt) {
    // A revoked token came back → someone stole it. Close ALL sessions of this user.
    await prisma.refreshToken.updateMany({ where: { userId: stored.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    return null;
  }
  if (stored.expiresAt < new Date() || !stored.user.isActive) return null;

  const consumed = await prisma.refreshToken.updateMany({
    where: { id: stored.id, revokedAt: null },      // only one request can "consume" it
    data: { revokedAt: new Date() },
  });
  if (consumed.count === 0) return null;

  return { user: stored.user, refresh: await issueRefreshToken(stored.userId) };
}
```

```text
Real user: refreshes with R1 → R1 revoked, gets R2
Thief:     refreshes with stolen R1 → R1 already revoked!
           → all of the user's tokens revoked → both thief and real user logged out
           → real user logs in again with the password, the thief can't
```

The `where: { revokedAt: null }` in `updateMany` is an atomic check. If two tabs send the same token at once, one gets `count 1` and the other `count 0`. Section 7 uses the same trick to reserve seats.

## Logout and password change

```ts
// logout: revoke only this device's refresh token + clear cookie
// password change: new hash + revoke all of this user's refresh tokens (log out every other device)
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

20 login tries per 15 minutes from one IP. Guessing passwords (brute-force) becomes slow. `app.set("trust proxy", 1)` is needed, otherwise everyone would share one limit through the IP of Vercel's proxy.
