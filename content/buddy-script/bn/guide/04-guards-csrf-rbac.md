---
title: "Guard: requireAuth, RBAC, CSRF origin check, rate limit"
summary: "API কীভাবে ঠিক করে তুমি কে আর কী করতে পারো, আর Next.js proxy যা শুধু একটা routing hint।"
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

- `bs_at` cookie পড়ে, বা browser না হলে `Bearer` header।
- Expire হওয়া token পায় আলাদা code `TOKEN_EXPIRED`, web client এটা দেখে refresh করে (section 5)।
- `postsRouter.use(requireAuth)` এক লাইনে সব post route protect করে।

## RBAC

```ts
// apps/api/src/modules/admin/admin.routes.ts
export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole("ADMIN"));
```

Role না মিললে `requireRole(...roles)` `403` দেয়। Route-level RBAC ছাড়াও service এর ভেতরে **owner check** আছে: post edit শুধু author; delete author বা admin।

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

- `SameSite=Lax` আগেই cross-site POST এ cookie আটকায়। এটা defence in depth।
- `Origin`/`Referer` না থাকলে (curl, server-to-server) allow: ওগুলো victim এর cookie বহন করে না।

## Rate limit

- Global: প্রতিটা **signed-in user** এর জন্য মিনিটে 600 request (key `user:<id>`), না হলে IP। User ধরে, কারণ সব traffic Next.js proxy হয়ে আসে, IP share হতে পারে।
- Login/register: 15 মিনিটে 10টা, key IP + email, `skipSuccessfulRequests: true`, তাই শুধু ভুলগুলো গোনা হয়।
- Post/comment লেখা: user প্রতি মিনিটে 30টা।

## Next.js proxy: শুধু hint

```ts
// apps/web/src/proxy.ts
// Only a routing hint: real authorization is enforced by the API on every request.
const SESSION_COOKIE = "bs_rt";
const PROTECTED = ["/feed", "/search", "/notifications"];
```

Next.js 16 এ পুরনো `middleware` এর নাম `proxy`। Refresh cookie না থাকলে `/feed` HTML পাঠানোর আগেই `/login?next=/feed` এ redirect করে। Signed-in user `/login` এ গেলে `/feed` এ যায়। এটা শুধু cookie **আছে কিনা** দেখে; আসল authority API।

Login এর পরে `next` এ redirect করার আগে এটা check করা হয়, open redirect আটকাতে:

```ts
// apps/web/src/lib/safe-redirect.ts
if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
```

## Private মানে 404, 403 না

```ts
// apps/api/src/modules/posts/posts.service.ts
export const visibleTo = (viewerId: string): Prisma.PostWhereInput => ({
  OR: [{ visibility: "PUBLIC" }, { authorId: viewerId }],
});
```

প্রতিটা post, like, liker আর comment route আগে `getVisiblePostOrThrow` call করে। অন্যের private post হুবহু না থাকা post এর মতো দেখায় (`404`), তাই তার অস্তিত্বই leak হয় না।
