---
title: "Auth: one Better Auth config, roles, and the admin gate"
summary: "Shared config, a role that users cannot set, an optimistic proxy, requireRole on every page and action, and owner setup."
---

## One config, two apps

```ts
// packages/auth/src/index.ts
export type Role = "customer" | "staff" | "manager" | "admin";
export const STAFF_ROLES: readonly Role[] = ["staff", "manager", "admin"];

/**
 * One Better Auth config shared by storefront and admin. Each app mounts it at /api/auth
 * and sets its own BETTER_AUTH_URL; cookies are scoped per app domain.
 */
```

Each app mounts it with two lines:

```ts
// apps/web/src/app/api/auth/[...all]/route.ts
import { auth, toNextJsHandler } from "@feeror/auth";

export const { GET, POST } = toNextJsHandler(auth);
```

Users, sessions and accounts are stored in Postgres through the Drizzle adapter. Sessions last 30 days, there is a rate limit (30 requests per 60 seconds), and the cookie prefix is `feeror`.

## Users cannot make themselves admin

```ts
// packages/auth/src/index.ts
user: {
  additionalFields: {
    role: { type: "string", required: false, defaultValue: "customer", input: false },
    phone: { type: "string", required: false, input: true },
  },
},
```

`input: false` means the sign-up API ignores a `role` sent by the client. Without it, anyone could POST `{ role: "admin" }` to sign-up. The database column is also an enum (`user_role`) with default `customer`.

## Two layers of protection in the admin

**Layer 1: the proxy (fast, optimistic).**

```ts
// apps/admin/src/proxy.ts
/** Optimistic gate: bounce visitors without a session cookie. Real role checks run on the server. */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request, { cookiePrefix: "feeror" })) {
```

In Next.js 16, `middleware.ts` is renamed `proxy.ts`. It only checks that a session **cookie exists** (no database call), and redirects to `/login?next=...`. A forged cookie gets past it; that is fine, because:

**Layer 2: `requireRole` (real check).**

```ts
// apps/admin/src/lib/auth.ts
const RANK: Record<Role, number> = { customer: 0, staff: 1, manager: 2, admin: 3 };

export async function requireRole(min: Exclude<Role, "customer"> = "staff"): Promise<StaffUser> {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  const role = ((user as { role?: string }).role ?? "customer") as Role;
  if (RANK[role] < RANK[min]) redirect(RANK[role] === 0 ? "/login?denied=1" : "/?denied=1");
```

- Roles are ranked, so "manager or above" is one comparison.
- `staff`: orders and inventory. `manager`: + products and categories. `admin`: + deleting products.
- It is called at the top of **every page and every server action**. Server actions are public POST endpoints; hiding a button is not security.
- `getStaffSession` is wrapped in React `cache`, so a layout and a page in the same request share one session lookup.

## First owner: /setup

```ts
// apps/admin/src/app/(auth)/setup/guard.ts
export function setupAllowed(token?: string | null): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  const expected = process.env.SETUP_TOKEN;
  return !!expected && token === expected;
}
```

`createOwnerAction` also refuses if an admin already exists. Why: on a fresh deployment the first person to open `/setup` would become owner. In production they must know `SETUP_TOKEN`.

## Demo accounts

Both sign-in pages have one-click demo buttons for every role (owner, manager, staff, customer), created by `npm run seed:demo`. The code comment says to remove them before a real launch, because anyone can use them.

## Storefront session

```ts
// apps/web/src/lib/session.ts
/** Current signed-in user, or null. Reads the request, so call it inside <Suspense>. */
export async function getUser() {
  await connection();
```

`connection()` tells Next.js this part depends on the request, so it is rendered per request and not baked into the cached page.
