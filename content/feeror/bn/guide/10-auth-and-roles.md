---
title: "Auth: একটা Better Auth config, role, আর admin-এর gate"
summary: "Shared config, user নিজে set করতে পারে না এমন role, optimistic proxy, প্রতিটা page ও action-এ requireRole, আর owner setup।"
---

## একটা config, দুইটা app

```ts
// packages/auth/src/index.ts
export type Role = "customer" | "staff" | "manager" | "admin";
export const STAFF_ROLES: readonly Role[] = ["staff", "manager", "admin"];

/**
 * One Better Auth config shared by storefront and admin. Each app mounts it at /api/auth
 * and sets its own BETTER_AUTH_URL; cookies are scoped per app domain.
 */
```

প্রতিটা app এটা দুই line-এ mount করে:

```ts
// apps/web/src/app/api/auth/[...all]/route.ts
import { auth, toNextJsHandler } from "@feeror/auth";

export const { GET, POST } = toNextJsHandler(auth);
```

User, session আর account Drizzle adapter দিয়ে Postgres-এ থাকে। Session 30 দিন, rate limit আছে (60 second-এ 30 request), আর cookie prefix `feeror`।

## User নিজেকে admin বানাতে পারে না

```ts
// packages/auth/src/index.ts
user: {
  additionalFields: {
    role: { type: "string", required: false, defaultValue: "customer", input: false },
    phone: { type: "string", required: false, input: true },
  },
},
```

`input: false` মানে sign-up API client-এর পাঠানো `role` ignore করে। এটা না থাকলে যে কেউ sign-up-এ `{ role: "admin" }` POST করতে পারত। Database column-ও একটা enum (`user_role`), default `customer`।

## Admin-এ দুই layer-এর protection

**Layer 1: proxy (দ্রুত, optimistic)।**

```ts
// apps/admin/src/proxy.ts
/** Optimistic gate: bounce visitors without a session cookie. Real role checks run on the server. */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request, { cookiePrefix: "feeror" })) {
```

Next.js 16-এ `middleware.ts`-এর নতুন নাম `proxy.ts`। এটা শুধু দেখে session **cookie আছে কিনা** (database call নেই), না থাকলে `/login?next=...`-এ পাঠায়। জাল cookie এটা পার হয়ে যেতে পারে; সমস্যা নেই, কারণ:

**Layer 2: `requireRole` (আসল check)।**

```ts
// apps/admin/src/lib/auth.ts
const RANK: Record<Role, number> = { customer: 0, staff: 1, manager: 2, admin: 3 };

export async function requireRole(min: Exclude<Role, "customer"> = "staff"): Promise<StaffUser> {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  const role = ((user as { role?: string }).role ?? "customer") as Role;
  if (RANK[role] < RANK[min]) redirect(RANK[role] === 0 ? "/login?denied=1" : "/?denied=1");
```

- Role-এর rank আছে, তাই "manager বা তার উপরে" একটা comparison।
- `staff`: order আর inventory। `manager`: + product আর category। `admin`: + product delete।
- এটা ডাকা হয় **প্রতিটা page আর প্রতিটা server action**-এর শুরুতে। Server action public POST endpoint; button লুকানো security না।
- `getStaffSession` React `cache`-এ wrap করা, তাই একই request-এ layout আর page একটা session lookup share করে।

## প্রথম owner: /setup

```ts
// apps/admin/src/app/(auth)/setup/guard.ts
export function setupAllowed(token?: string | null): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  const expected = process.env.SETUP_TOKEN;
  return !!expected && token === expected;
}
```

Admin আগেই থাকলে `createOwnerAction`-ও refuse করে। কেন: নতুন deploy-এ যে প্রথম `/setup` খুলবে সে-ই owner হয়ে যেত। Production-এ তাকে `SETUP_TOKEN` জানতে হবে।

## Demo account

দুইটা sign-in page-এই প্রতিটা role-এর (owner, manager, staff, customer) one-click demo button আছে, `npm run seed:demo` দিয়ে তৈরি। Code-এর comment বলে আসল launch-এর আগে এগুলো মুছে দিতে, কারণ যে কেউ ব্যবহার করতে পারে।

## Storefront-এর session

```ts
// apps/web/src/lib/session.ts
/** Current signed-in user, or null. Reads the request, so call it inside <Suspense>. */
export async function getUser() {
  await connection();
```

`connection()` Next.js-কে বলে এই অংশ request-এর উপর নির্ভর করে, তাই এটা প্রতিটা request-এ render হয়, cached page-এ bake হয়ে যায় না।
