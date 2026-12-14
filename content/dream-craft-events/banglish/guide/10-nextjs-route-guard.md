---
title: "Next.js route guard (proxy.ts)"
summary: "Page render howar age JWT check, expire hole refresh, bhul role hole redirect, ar open redirect theke bacha."
---

Next.js 16 e `middleware.ts` er notun nam **`proxy.ts`**. Eta matcher er route gulote page render er **age** server e chole.

```ts
export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register", "/checkout/:path*"],
};
```

## JWT verify, jose diye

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

- `jsonwebtoken` na, `jose` keno? `jose` Web Crypto API use kore, tai edge/web runtime e chole. `jsonwebtoken` Node er `crypto` chay.
- Tai frontend er `.env` e o eki `JWT_ACCESS_SECRET` lage. Shudhu verify kore, kokhono token banay na.
- `algorithms: ["HS256"]` fix kora: `alg: none` diye jal token pathale reject hoy.

## Chaar ta case

```ts
if (pathname === "/login" || pathname === "/register") {
  if (role) return NextResponse.redirect(new URL("/dashboard", request.url));   // login kora → dashboard
  return NextResponse.next();
}
if (!role) {
  if (hasRefresh) return NextResponse.redirect(`/api/auth/refresh?redirect=${target}`);  // access expire, refresh ache
  return NextResponse.redirect(`/login?redirect=${target}`);                             // kono session nai
}
if (!canAccess(pathname, role)) return NextResponse.redirect("/dashboard?denied=1");    // bhul role
return NextResponse.next();
```

(Code chhoto kore dekhano. Asol code e redirect er jonno `new URL(..., request.url)` banano hoy ar `searchParams.set("redirect", target)` diye query boshano hoy.)

## Refresh, browser navigation diye

Access token 15 minute e expire hoy. User 1 ghonta por `/dashboard` khulle proxy dekhe access nai kintu `refresh_token` ache. Tokhon `/api/auth/refresh?redirect=/dashboard` e pathay. Eta Express er **GET** route:

```ts
router.get("/refresh", async (req, res) => {
  const raw = typeof req.query.redirect === "string" ? req.query.redirect : "/";
  const redirect = raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") ? raw : "/";
  const session = await refreshSession(res, req.cookies?.[REFRESH_COOKIE]);
  if (!session) return res.redirect(303, `/login?redirect=${encodeURIComponent(redirect)}`);
  res.redirect(303, redirect);      // notun cookie set hoye ferot
});
```

User shudhu ekta redirect dekhe, login page na.

## Open redirect

`?redirect=//evil.com` dile `//evil.com` browser e onno site hishebe khule. Login er por user ke phishing site e pathano jeto. Tai shudhu `/` diye shuru, kintu `//` ba `/\` na, emon path allowed. Frontend e `safeRedirect()` eki kaj kore.

## Ekta niyom, duijon user

```ts
// lib/access.ts
export const ROUTE_ACCESS = [
  { prefix: "/dashboard/admin",  roles: ["ADMIN"] },
  { prefix: "/dashboard/manage", roles: ["ORGANIZER", "ADMIN"] },
  { prefix: "/dashboard/become-organizer", roles: ["USER"] },
  { prefix: "/dashboard",        roles: ["USER", "ORGANIZER", "ADMIN"] },
];
```

Proxy ar dashboard sidebar duijon ei list use kore, tai menu te ja dekha jay, dhukte o tai deya hoy. Kono din duitar moddhe gormil hoy na.

> Guard shudhu **UX**. Express nijeo protita API te `authorize()` diye eki niyom check kore. Frontend er check bypass kora jay, backend er ta na.
