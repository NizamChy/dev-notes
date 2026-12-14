---
title: "Next.js route guard (proxy.ts)"
summary: "Page render হওয়ার আগে JWT check, expire হলে refresh, ভুল role হলে redirect, আর open redirect থেকে বাঁচা।"
---

Next.js 16 এ `middleware.ts` এর নতুন নাম **`proxy.ts`**। এটা matcher এর route গুলোতে page render এর **আগে** server এ চলে।

```ts
export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register", "/checkout/:path*"],
};
```

## JWT verify, jose দিয়ে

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

- `jsonwebtoken` না, `jose` কেন? `jose` Web Crypto API use করে, তাই edge/web runtime এ চলে। `jsonwebtoken` Node এর `crypto` চায়।
- তাই frontend এর `.env` এও একই `JWT_ACCESS_SECRET` লাগে। শুধু verify করে, কখনো token বানায় না।
- `algorithms: ["HS256"]` fix করা: `alg: none` দিয়ে জাল token পাঠালে reject হয়।

## চারটা case

```ts
if (pathname === "/login" || pathname === "/register") {
  if (role) return NextResponse.redirect(new URL("/dashboard", request.url));   // login করা → dashboard
  return NextResponse.next();
}
if (!role) {
  if (hasRefresh) return NextResponse.redirect(`/api/auth/refresh?redirect=${target}`);  // access expire, refresh আছে
  return NextResponse.redirect(`/login?redirect=${target}`);                             // কোনো session নেই
}
if (!canAccess(pathname, role)) return NextResponse.redirect("/dashboard?denied=1");    // ভুল role
return NextResponse.next();
```

(Code ছোট করে দেখানো। আসল code এ redirect এর জন্য `new URL(..., request.url)` বানানো হয় আর `searchParams.set("redirect", target)` দিয়ে query বসানো হয়।)

## Refresh, browser navigation দিয়ে

Access token 15 minute এ expire হয়। User 1 ঘণ্টা পর `/dashboard` খুললে proxy দেখে access নেই কিন্তু `refresh_token` আছে। তখন `/api/auth/refresh?redirect=/dashboard` এ পাঠায়। এটা Express এর **GET** route:

```ts
router.get("/refresh", async (req, res) => {
  const raw = typeof req.query.redirect === "string" ? req.query.redirect : "/";
  const redirect = raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") ? raw : "/";
  const session = await refreshSession(res, req.cookies?.[REFRESH_COOKIE]);
  if (!session) return res.redirect(303, `/login?redirect=${encodeURIComponent(redirect)}`);
  res.redirect(303, redirect);      // নতুন cookie set হয়ে ফেরত
});
```

User শুধু একটা redirect দেখে, login page না।

## Open redirect

`?redirect=//evil.com` দিলে `//evil.com` browser এ অন্য site হিসেবে খোলে। Login এর পর user কে phishing site এ পাঠানো যেত। তাই শুধু `/` দিয়ে শুরু, কিন্তু `//` বা `/\` না, এমন path allowed। Frontend এ `safeRedirect()` একই কাজ করে।

## একটা নিয়ম, দুইজন user

```ts
// lib/access.ts
export const ROUTE_ACCESS = [
  { prefix: "/dashboard/admin",  roles: ["ADMIN"] },
  { prefix: "/dashboard/manage", roles: ["ORGANIZER", "ADMIN"] },
  { prefix: "/dashboard/become-organizer", roles: ["USER"] },
  { prefix: "/dashboard",        roles: ["USER", "ORGANIZER", "ADMIN"] },
];
```

Proxy আর dashboard sidebar দুইজনই এই list use করে, তাই menu তে যা দেখা যায়, ঢুকতেও তা-ই দেওয়া হয়। কোনো দিন দুইটার মধ্যে গরমিল হয় না।

> Guard শুধু **UX**। Express নিজেও প্রতিটা API তে `authorize()` দিয়ে একই নিয়ম check করে। Frontend এর check bypass করা যায়, backend এর টা না।
