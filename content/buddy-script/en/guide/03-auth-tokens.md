---
title: "Auth: access JWT + rotating refresh token"
summary: "15-minute JWT, opaque 30-day refresh token stored as a hash, rotation with reuse detection, both in httpOnly cookies."
---

Two tokens, two jobs:

| Token | Form | Life | Stored on server? |
| --- | --- | --- | --- |
| Access (`bs_at`) | JWT, HS256 | 15 min (`ACCESS_TOKEN_TTL_SECONDS`) | No, verified by signature |
| Refresh (`bs_rt`) | Random 48 bytes, base64url | 30 days (`REFRESH_TOKEN_TTL_DAYS`) | Only its SHA-256 hash, in `sessions` |

## Signing the access token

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

The payload is just `{ sub: userId, role }`. Verification pins `algorithms: ["HS256"]`, issuer and audience, so a token for another app or with `alg: none` is rejected. `env.ts` requires the secret to be at least 32 characters.

## Cookies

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

- `httpOnly`: JavaScript can't read it, so XSS can't steal the token.
- "Remember me" off: the refresh cookie has no `expires`, so it dies with the browser session (the server expiry still applies).

## Login safety

```ts
// apps/api/src/modules/auth/auth.service.ts
export async function verifyCredentials(email: string, password: string): Promise<User> {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !ok) throw unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
  return user;
}
```

- bcrypt with cost 12.
- Unknown email still runs a bcrypt compare against a dummy hash, so timing doesn't reveal which emails exist. Same generic message for both cases.
- Password policy (zod): 8-72 chars, lowercase, uppercase, number. 72 because bcrypt only uses the first 72 bytes.

## Rotation with reuse detection

Every `/auth/refresh` revokes the presented token and issues a new one in the **same family**:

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

Idea: a revoked token should never come back. If it does (after 10 s), someone copied it, so the **whole family** is revoked and both the thief and the user must log in again.

The revoke itself is a conditional update, so only one concurrent request wins:

```ts
// apps/api/src/modules/auth/auth.service.ts
const { count } = await prisma.session.updateMany({
  where: { id: existing.id, revokedAt: null },
  data: { revokedAt: new Date() },
});
if (count === 0) throw unauthorized("Session expired, please log in again", "SESSION_INVALID");
```

Logout revokes the refresh token row and clears both cookies.
