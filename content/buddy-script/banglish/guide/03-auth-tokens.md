---
title: "Auth: access JWT + rotating refresh token"
summary: "15 minute er JWT, 30 din er opaque refresh token hash hishebe rakha, reuse detection shoho rotation, duitai httpOnly cookie te."
---

Duita token, duita kaj:

| Token | Rup | Ayu | Server e rakha? |
| --- | --- | --- | --- |
| Access (`bs_at`) | JWT, HS256 | 15 min (`ACCESS_TOKEN_TTL_SECONDS`) | Na, signature diye verify |
| Refresh (`bs_rt`) | Random 48 byte, base64url | 30 din (`REFRESH_TOKEN_TTL_DAYS`) | Shudhu SHA-256 hash, `sessions` e |

## Access token sign kora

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

Payload shudhu `{ sub: userId, role }`. Verify korar shomoy `algorithms: ["HS256"]`, issuer ar audience fix kora, tai onno app er token ba `alg: none` token reject hoy. `env.ts` secret ke kompokkhe 32 character hote bole.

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

- `httpOnly`: JavaScript porte pare na, tai XSS token churi korte pare na.
- "Remember me" off: refresh cookie te `expires` nai, tai browser session sheshe mure jay (server er expiry tobuo thake).

## Login er nirapotta

```ts
// apps/api/src/modules/auth/auth.service.ts
export async function verifyCredentials(email: string, password: string): Promise<User> {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !ok) throw unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
  return user;
}
```

- bcrypt, cost 12.
- Email na thakleo ekta dummy hash er sathe bcrypt compare chole, tai timing dekhe bojha jay na kon email ache. Duita khetre-i ekoi generic message.
- Password policy (zod): 8-72 character, lowercase, uppercase, number. 72 karon bcrypt shudhu prothom 72 byte use kore.

## Reuse detection shoho rotation

Protita `/auth/refresh` deya token revoke kore ar **same family** te notun token dey:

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

Idea: revoke howa token kokhono abar ashar kotha na. Ashle (10 sec er pore), keu copy koreche, tai **puro family** revoke, chor ar user duijonkei abar login korte hobe.

Revoke ta nijei conditional update, tai concurrent request er moddhe shudhu ekta jete:

```ts
// apps/api/src/modules/auth/auth.service.ts
const { count } = await prisma.session.updateMany({
  where: { id: existing.id, revokedAt: null },
  data: { revokedAt: new Date() },
});
if (count === 0) throw unauthorized("Session expired, please log in again", "SESSION_INVALID");
```

Logout refresh token er row revoke kore ar duita cookie-i clear kore.
