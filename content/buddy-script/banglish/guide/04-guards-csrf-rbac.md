---
title: "Guard: requireAuth, RBAC, CSRF origin check, rate limit"
summary: "API kivabe thik kore tumi ke ar ki korte paro, ar Next.js proxy ja shudhu ekta routing hint."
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

- `bs_at` cookie pore, ba browser na hole `Bearer` header.
- Expire howa token pay alada code `TOKEN_EXPIRED`, web client eta dekhe refresh kore (section 5).
- `postsRouter.use(requireAuth)` ek line e shob post route protect kore.

## RBAC

```ts
// apps/api/src/modules/admin/admin.routes.ts
export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole("ADMIN"));
```

Role na mille `requireRole(...roles)` `403` dey. Route-level RBAC chara service er bhitore **owner check** ache: post edit shudhu author; delete author ba admin.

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

- `SameSite=Lax` agei cross-site POST e cookie atkay. Eta defence in depth.
- `Origin`/`Referer` na thakle (curl, server-to-server) allow: ogulo victim er cookie bohon kore na.

## Rate limit

- Global: protita **signed-in user** er jonno minute e 600 request (key `user:<id>`), na hole IP. User dhore, karon shob traffic Next.js proxy hoye ashe, IP share hote pare.
- Login/register: 15 minute e 10 ta, key IP + email, `skipSuccessfulRequests: true`, tai shudhu bhul gulo gona hoy.
- Post/comment likha: user proti minute e 30 ta.

## Next.js proxy: shudhu hint

```ts
// apps/web/src/proxy.ts
// Only a routing hint: real authorization is enforced by the API on every request.
const SESSION_COOKIE = "bs_rt";
const PROTECTED = ["/feed", "/search", "/notifications"];
```

Next.js 16 e purono `middleware` er naam `proxy`. Refresh cookie na thakle `/feed` HTML pathanor agei `/login?next=/feed` e redirect kore. Signed-in user `/login` e gele `/feed` e jay. Eta shudhu cookie **ache kina** dekhe; ashol authority API.

Login er pore `next` e redirect korar age eta check kora hoy, open redirect atkate:

```ts
// apps/web/src/lib/safe-redirect.ts
if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
```

## Private mane 404, 403 na

```ts
// apps/api/src/modules/posts/posts.service.ts
export const visibleTo = (viewerId: string): Prisma.PostWhereInput => ({
  OR: [{ visibility: "PUBLIC" }, { authorId: viewerId }],
});
```

Protita post, like, liker ar comment route age `getVisiblePostOrThrow` call kore. Onner private post hubohu na thaka post er moto dekhay (`404`), tai tar ostittoi leak hoy na.
