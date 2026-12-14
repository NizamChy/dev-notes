---
title: "Auth: phone OTP, staff passwords and roles"
summary: "Better Auth's phone-number plugin for customers, passwords for staff, a user_role table with store-scoped roles, and Hono middleware to check them."
---

## Customers: phone + one-time code

```ts
// apps/api/src/auth/auth.ts
phoneNumber({
  otpLength: 6,
  expiresIn: 300,
  allowedAttempts: 5,
  phoneNumberValidator: (phone) => /^01[3-9]\d{8}$/.test(phone),
  signUpOnVerification: { getTempEmail: (phone) => `${phone}@${TEMP_EMAIL_DOMAIN}`, getTempName: () => "" },
  sendOTP: async ({ phoneNumber: phone, code }) => { ... },
}),
```

- 6 digits, 5 minutes, 5 tries. The regex is the Bangladeshi mobile format.
- First successful verify **creates the account** (sign-up on verification). Better Auth wants an email, so a fake one on an `.invalid` domain is used.
- The session is an **HTTP-only cookie**, 30 days, refreshed once a day. JavaScript in the page can't read it.
- SMS goes through BulkSMSBD (`src/auth/sms.ts`). Without an SMS key the API runs in demo behaviour: the code comes back in the `send-otp` response.

Customer routes wrap this (`apps/api/src/modules/customer/customer.ts`): `send-otp`, `verify-otp`, `register`, `me`, `logout`, `demo-login`. Phone numbers are normalised first (`+880`, spaces and dashes accepted).

## A guard that matters

```ts
// Staff accounts must never be reachable with an echoed code.
if (await hasStaffRole(phone)) {
  throw new APIError("FORBIDDEN", { message: "SMS sign-in is not configured for this account" });
}
```

When no SMS provider is configured, the OTP is echoed back. That is fine for a demo customer, but it would let anyone log in as an admin by typing the admin's phone number. So echoed codes are refused for any account with a non-customer role. Staff sign in at `/admin/login` with **phone + password** instead, set through a one-time setup link.

## Hooks on create

```ts
databaseHooks: {
  user: { create: { after: async (created) => {
    await db.insert(userRole).values({ userId: created.id, role: "customer" }).onConflictDoNothing();
    await db.insert(customers).values({ userId: created.id }).onConflictDoNothing();
  } } },
  session: { create: { before: async (s) => { ... if (u?.banned) return false; } } },
},
```

Every new user gets the `customer` role and a customer profile. A banned user can't get a session.

## Roles

```ts
// apps/api/src/db/schema/auth.ts
export const ROLES = [
  "super_admin", "admin", "support", "finance", "content_manager",   // platform (global)
  "merchant_owner", "merchant_manager", "merchant_staff",            // tied to one store
  "rider", "doctor", "service_provider",                             // service side
  "customer",
] as const;
...
unique("user_role_unique").on(t.userId, t.role, t.storeId).nullsNotDistinct(),
check("user_role_scope",
  sql`(${t.role} IN ('merchant_owner','merchant_manager','merchant_staff')) = (${t.storeId} IS NOT NULL)`),
```

- A user can hold **several roles** (a customer who also manages a shop).
- The **CHECK constraint** forces store roles to have a `store_id` and global roles to have none. The database itself refuses bad data.
- `NULLS NOT DISTINCT` makes the unique key work for global roles too (normally two `NULL`s are "different" and would allow duplicates).

## Middleware

```ts
// apps/api/src/auth/middleware.ts
export const sessionLoader = ({ auth }: Auth) => createMiddleware<AuthEnv>(async (c, next) => {
  const found = await auth.api.getSession({ headers: c.req.raw.headers });
  c.set("user", found?.user ?? null);
  ...
});

export const requireRole = (db, roles, opts = {}) => createMiddleware<AuthEnv>(async (c, next) => {
  const current = c.get("user");
  if (!current) return unauthorized(c);                                   // 401
  if (!(await hasRole(db, current.id, roles, opts.store?.(c)))) {
    return c.json({ success: false, message: "You don't have access to this" }, 403);
  }
  await next();
});
```

- `requireUser` → 401 if not logged in. `requireRole` → 403 if logged in but not allowed.
- `super_admin` passes every check. Store roles only count for **their own** store (`opts.store` reads the store id from the route).
- The admin panel loads an `Access` object once per request (`modules/admin/access.ts`) so merchants only ever see their own stores, riders only their deliveries, doctors only their appointments.
- Super admins come from the `SUPER_ADMIN_PHONES` env var at deploy time and are **protected**: only the same person can block them or remove their roles.
