---
title: "Next.js route guard (proxy.ts)"
summary: "Checking the JWT before a page renders, refreshing when it has expired, redirecting on the wrong role, and avoiding open redirects."
---

In Next.js 16, `middleware.ts` has a new name: **`proxy.ts`**. It runs on the server **before** the page renders, for the routes in the matcher.

```ts
export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register", "/checkout/:path*"],
};
```

## Verifying the JWT with jose

```ts
import { jwtVerify } from "jose";
const secret = new TextEncoder().encode(process.env.JWT_ACCESS_SECRET ?? "");

async function readRole(token: string | undefined): Promise<Role | null> {
  if (!token || !process.env.JWT_ACCESS_SECRET) return null;
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    return (payload.role as Role) ?? null;
  } catch { return null; }
}
```

- Why `jose` and not `jsonwebtoken`? `jose` uses the Web Crypto API, so it runs in the edge/web runtime. `jsonwebtoken` needs Node's `crypto`.
- So the frontend's `.env` needs the same `JWT_ACCESS_SECRET` too. It only verifies, it never creates tokens.
- `algorithms: ["HS256"]` is fixed: a fake token sent with `alg: none` is rejected.

## Four cases

```ts
if (pathname === "/login" || pathname === "/register") {
  if (role) return NextResponse.redirect(new URL("/dashboard", request.url));   // logged in → dashboard
  return NextResponse.next();
}
if (!role) {
  if (hasRefresh) return NextResponse.redirect(`/api/auth/refresh?redirect=${target}`);  // access expired, refresh present
  return NextResponse.redirect(`/login?redirect=${target}`);                             // no session at all
}
if (!canAccess(pathname, role)) return NextResponse.redirect("/dashboard?denied=1");    // wrong role
return NextResponse.next();
```

(The code is shortened here. The real code builds `new URL(..., request.url)` for the redirect and sets the query with `searchParams.set("redirect", target)`.)

## Refresh through browser navigation

The access token expires in 15 minutes. If the user opens `/dashboard` an hour later, the proxy sees no access token but a `refresh_token`. It then sends them to `/api/auth/refresh?redirect=/dashboard`. This is an Express **GET** route:

```ts
router.get("/refresh", async (req, res) => {
  const raw = typeof req.query.redirect === "string" ? req.query.redirect : "/";
  const redirect = raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") ? raw : "/";
  const session = await refreshSession(res, req.cookies?.[REFRESH_COOKIE]);
  if (!session) return res.redirect(303, `/login?redirect=${encodeURIComponent(redirect)}`);
  res.redirect(303, redirect);      // new cookie set, send back
});
```

The user only sees a redirect, not the login page.

## Open redirect

With `?redirect=//evil.com`, the browser opens `//evil.com` as another site. After login the user could be sent to a phishing site. So only paths that start with `/`, but not `//` or `/\`, are allowed. On the frontend, `safeRedirect()` does the same.

## One rule, two users

```ts
// lib/access.ts
export const ROUTE_ACCESS = [
  { prefix: "/dashboard/admin",  roles: ["ADMIN"] },
  { prefix: "/dashboard/manage", roles: ["ORGANIZER", "ADMIN"] },
  { prefix: "/dashboard/become-organizer", roles: ["USER"] },
  { prefix: "/dashboard",        roles: ["USER", "ORGANIZER", "ADMIN"] },
];
```

Both the proxy and the dashboard sidebar use this list, so what shows in the menu is exactly what you're allowed into. The two can never drift apart.

> The guard is only **UX**. Express itself checks the same rule on every API with `authorize()`. The frontend check can be bypassed, the backend one can't.
