---
title: "Access token, refresh token, rotation"
summary: "15 minute er JWT, 7 diner opaque refresh token, httpOnly cookie, ar churi kora token dhorar upay."
---

EventHive e ekta JWT chilo, client nijei rakhto. Ekhane duita token, duitai httpOnly cookie te.

| | Access token | Refresh token |
| --- | --- | --- |
| Ki | JWT (HS256) | 48 byte random string |
| Meyad | 15 minute | 7 din |
| DB te | Na (stateless) | Hash ta ache |
| Kaj | Protita request e "ami ke" proman | Notun access token neya |

**Duita keno?** JWT ekbar dile meyad shesh howar age batil kora kothin. Tai meyad chhoto (15 min). Kintu user ke proti 15 minute e login korano jay na, tai lomba meyadi refresh token, ja DB te thake ar je kono shomoy revoke kora jay.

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

- **httpOnly**: JavaScript (`document.cookie`) porte pare na. XSS hoyeo token churi kora jay na. localStorage e rakhle seta jeto.
- **secure**: shudhu HTTPS e pathay.
- **sameSite: "lax"**: onno site theke POST e cookie jay na, tai CSRF onek kome.

## Refresh token DB te hash hoye thake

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

Password er moto: DB leak holeo hash diye login kora jay na. bcrypt na keno? Token ta already 48 byte random, brute-force ashombhob. Tai druto HMAC e jothesto, ar `tokenHash @unique` diye shorashori khuja jay.

## Rotation ar reuse detection

```ts
export async function rotateRefreshToken(token: string) {
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hashRefreshToken(token) }, include: { user: true } });
  if (!stored) return null;

  if (stored.revokedAt) {
    // Batil token abar eseche → keu churi korechhe. Ei user er SHOB session bondho.
    await prisma.refreshToken.updateMany({ where: { userId: stored.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    return null;
  }
  if (stored.expiresAt < new Date() || !stored.user.isActive) return null;

  const consumed = await prisma.refreshToken.updateMany({
    where: { id: stored.id, revokedAt: null },      // shudhu ekjon e "khete" parbe
    data: { revokedAt: new Date() },
  });
  if (consumed.count === 0) return null;

  return { user: stored.user, refresh: await issueRefreshToken(stored.userId) };
}
```

```text
Asol user: R1 diye refresh → R1 batil, R2 pelo
Chor:      churi kora R1 diye refresh → R1 already revoked!
           → user er shob token batil → chor ar asol user duijon e logout
           → asol user password diye abar login kore, chor ar pare na
```

`updateMany` er `where: { revokedAt: null }` ekta atomic check. Duita tab eksathe eki token pathale ekta pabe `count 1`, arekta `count 0`. Section 7 e seat reserve korte eki trick use hoy.

## Logout ar password change

```ts
// logout: shudhu ei device er refresh token revoke + cookie clear
// password change: notun hash + ei user er shob refresh token revoke (onno sob device logout)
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

Ek IP theke 15 minute e 20 bar login try. Password onuman kore dekha (brute-force) dhime hoye jay. `app.set("trust proxy", 1)` dorkar, noyto Vercel er proxy er IP diye shobai eki limit e porto.
