---
title: "Auth: phone OTP, staff password ar role"
summary: "Customer er jonno Better Auth er phone-number plugin, staff er jonno password, store-scoped role shoho user_role table, ar check korar Hono middleware."
---

## Customer: phone + one-time code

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

- 6 digit, 5 minute, 5 bar chesta. Regex ta Bangladeshi mobile er format.
- Prothom shothik verify e **account toiri** hoy (sign-up on verification). Better Auth email chay, tai `.invalid` domain er ekta nokol email deya hoy.
- Session ekta **HTTP-only cookie**, 30 din, dine ekbar refresh. Page er JavaScript eta porte pare na.
- SMS jay BulkSMSBD diye (`src/auth/sms.ts`). SMS key na thakle API demo behaviour e chole: code ta `send-otp` er response ei ferot ashe.

Customer route gula eta ghire (`apps/api/src/modules/customer/customer.ts`): `send-otp`, `verify-otp`, `register`, `me`, `logout`, `demo-login`. Phone number age normalise hoy (`+880`, space, dash chole).

## Ekta joruri guard

```ts
// Staff accounts must never be reachable with an echoed code.
if (await hasStaffRole(phone)) {
  throw new APIError("FORBIDDEN", { message: "SMS sign-in is not configured for this account" });
}
```

SMS provider na thakle OTP response e ferot ashe. Demo customer er jonno thik ache, kintu tahole je keu admin er phone number likhe admin hoye login korte parto. Tai customer chara onno role ache emon account er jonno echo kora code bondho. Staff `/admin/login` e **phone + password** diye dhoke, password set hoy ekta one-time setup link diye.

## Create er hook

```ts
databaseHooks: {
  user: { create: { after: async (created) => {
    await db.insert(userRole).values({ userId: created.id, role: "customer" }).onConflictDoNothing();
    await db.insert(customers).values({ userId: created.id }).onConflictDoNothing();
  } } },
  session: { create: { before: async (s) => { ... if (u?.banned) return false; } } },
},
```

Protita notun user `customer` role ar ekta customer profile pay. Banned user session pay na.

## Role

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

- Ekjon user er **onek role** thakte pare (customer jini ekta dokan o chalan).
- **CHECK constraint** store role e `store_id` badhyotamulok, global role e nishiddho kore. Database nijei kharap data ferot dey.
- `NULLS NOT DISTINCT` global role er jonno o unique key kaj koray (shadharonoto duita `NULL` "alada", tai duplicate dhuke jeto).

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

- `requireUser` → login na thakle 401. `requireRole` → login ache kintu onumoti nai hole 403.
- `super_admin` shob check paar hoy. Store role shudhu **nijer** store e gona hoy (`opts.store` route theke store id pore).
- Admin panel request proti ekbar ekta `Access` object load kore (`modules/admin/access.ts`), tai merchant shudhu nijer store, rider shudhu nijer delivery, doctor shudhu nijer appointment dekhe.
- Super admin ashe deploy er shomoy `SUPER_ADMIN_PHONES` env var theke, ar tara **protected**: shudhu oi manush nijei take block korte ba role shorate pare.
