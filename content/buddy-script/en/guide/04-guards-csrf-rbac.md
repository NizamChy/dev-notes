---
title: "Guards: requireAuth, RBAC, CSRF origin check, rate limits"
summary: "How the API decides who you are and what you may do, plus the Next.js proxy that is only a routing hint."
---

## requireAuth

```ts
// apps/api/src/middleware/auth.ts
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = readToken(req);
  if (!token) return next(unauthorized());
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      // The client reacts to this code by calling /auth/refresh and retrying once.
      return next(unauthorized("Access token expired", "TOKEN_EXPIRED"));
    }
    next(unauthorized("Invalid access token"));
  }
}
```

- Reads the `bs_at` cookie, or a `Bearer` header for non-browser clients.
- An expired token gets a special code `TOKEN_EXPIRED`, which the web client uses to refresh (section 5).
- `postsRouter.use(requireAuth)` protects every post route at once.

## RBAC

```ts
// apps/api/src/modules/admin/admin.routes.ts
export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole("ADMIN"));
```

`requireRole(...roles)` returns `403` if the role doesn't match. Besides route-level RBAC there are **owner checks** inside services: only the author edits a post; the author or an admin deletes it.

## CSRF: SameSite + origin allow-list

```ts
// apps/api/src/middleware/security.ts
export function originGuard(req: Request, _res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method)) return next();
  const origin = req.headers.origin ?? refererOrigin(req.headers.referer);
  if (!origin) return next();
  if (env.corsOrigins.includes(origin)) return next();
  next(forbidden("Cross-origin request blocked"));
}
```

- `SameSite=Lax` already stops cookies on cross-site POSTs. This is defence in depth.
- No `Origin`/`Referer` (curl, server-to-server) is allowed: such requests carry no victim's cookies anyway.

## Rate limiting

- Global: 600 requests/minute per **signed-in user** (key `user:<id>`), falling back to IP. Per user, because all traffic arrives through the Next.js proxy and IPs can be shared.
- Login/register: 10 per 15 minutes keyed by IP + email, `skipSuccessfulRequests: true`, so only failures count.
- Post/comment writes: 30 per minute per user.

## Next.js proxy: only a hint

```ts
// apps/web/src/proxy.ts
// Only a routing hint: real authorization is enforced by the API on every request.
const SESSION_COOKIE = "bs_rt";
const PROTECTED = ["/feed", "/search", "/notifications"];
```

In Next.js 16 the old `middleware` is called `proxy`. If there is no refresh cookie, `/feed` redirects to `/login?next=/feed` before any HTML is sent. Signed-in users visiting `/login` go to `/feed`. It only checks that the cookie **exists**; the API is the real authority.

The `next` value is validated before redirecting after login, to block open redirects:

```ts
// apps/web/src/lib/safe-redirect.ts
if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
```

## Private means 404, not 403

```ts
// apps/api/src/modules/posts/posts.service.ts
export const visibleTo = (viewerId: string): Prisma.PostWhereInput => ({
  OR: [{ visibility: "PUBLIC" }, { authorId: viewerId }],
});
```

Every post, like, liker and comment route first calls `getVisiblePostOrThrow`. Someone else's private post looks exactly like a missing one (`404`), so its existence isn't leaked.
