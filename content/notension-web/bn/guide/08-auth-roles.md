---
title: "Auth: phone OTP, staff password আর role"
summary: "Customer-এর জন্য Better Auth-এর phone-number plugin, staff-এর জন্য password, store-scoped role সহ user_role table, আর check করার Hono middleware।"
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

- 6 digit, 5 minute, 5 বার চেষ্টা। Regex টা বাংলাদেশি mobile-এর format।
- প্রথম সফল verify-এ **account তৈরি** হয় (sign-up on verification)। Better Auth email চায়, তাই `.invalid` domain-এর একটা নকল email দেওয়া হয়।
- Session একটা **HTTP-only cookie**, 30 দিন, দিনে একবার refresh। Page-এর JavaScript এটা পড়তে পারে না।
- SMS যায় BulkSMSBD দিয়ে (`src/auth/sms.ts`)। SMS key না থাকলে API demo behaviour-এ চলে: code টা `send-otp`-এর response-এই ফেরত আসে।

Customer route গুলো এটা ঘিরে (`apps/api/src/modules/customer/customer.ts`): `send-otp`, `verify-otp`, `register`, `me`, `logout`, `demo-login`। Phone number আগে normalise হয় (`+880`, space, dash চলে)।

## একটা জরুরি guard

```ts
// Staff accounts must never be reachable with an echoed code.
if (await hasStaffRole(phone)) {
  throw new APIError("FORBIDDEN", { message: "SMS sign-in is not configured for this account" });
}
```

SMS provider না থাকলে OTP response-এ ফেরত আসে। Demo customer-এর জন্য ঠিক আছে, কিন্তু তাহলে যে কেউ admin-এর phone number লিখে admin হয়ে login করতে পারত। তাই customer ছাড়া অন্য role আছে এমন account-এর জন্য echo করা code বন্ধ। Staff `/admin/login`-এ **phone + password** দিয়ে ঢোকে, password set হয় একটা one-time setup link দিয়ে।

## Create-এর hook

```ts
databaseHooks: {
  user: { create: { after: async (created) => {
    await db.insert(userRole).values({ userId: created.id, role: "customer" }).onConflictDoNothing();
    await db.insert(customers).values({ userId: created.id }).onConflictDoNothing();
  } } },
  session: { create: { before: async (s) => { ... if (u?.banned) return false; } } },
},
```

প্রতিটা নতুন user `customer` role আর একটা customer profile পায়। Banned user session পায় না।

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

- একজন user-এর **অনেক role** থাকতে পারে (customer যিনি একটা দোকানও চালান)।
- **CHECK constraint** store role-এ `store_id` বাধ্যতামূলক, global role-এ নিষিদ্ধ করে। Database নিজেই খারাপ data ফেরত দেয়।
- `NULLS NOT DISTINCT` global role-এর জন্যও unique key কাজ করায় (সাধারণত দুটো `NULL` "আলাদা", তাই duplicate ঢুকে যেত)।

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

- `requireUser` → login না থাকলে 401। `requireRole` → login আছে কিন্তু অনুমতি নেই হলে 403।
- `super_admin` সব check পার হয়। Store role শুধু **নিজের** store-এ গোনা হয় (`opts.store` route থেকে store id পড়ে)।
- Admin panel request প্রতি একবার একটা `Access` object load করে (`modules/admin/access.ts`), তাই merchant শুধু নিজের store, rider শুধু নিজের delivery, doctor শুধু নিজের appointment দেখে।
- Super admin আসে deploy-এর সময় `SUPER_ADMIN_PHONES` env var থেকে, আর তারা **protected**: শুধু ওই মানুষ নিজেই তাকে block করতে বা role সরাতে পারে।
