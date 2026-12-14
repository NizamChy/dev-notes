---
title: "Admin login: Supabase Auth + email allowlist"
summary: "দুটো Supabase client, session refresh করা proxy, আর প্রতিটা page আর action-এর শুরুতে requireAdmin()।"
---

## দুটো client, দুটো কাজ

```ts
// src/lib/supabase/service.ts
/**
 * Server-only client with the secret key. It bypasses RLS, so it must only be
 * used in server actions / server components after the caller is authorised
 * (or for the public order flow, which validates every field itself).
 */
export function serviceClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  ...
  return createClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
```

```ts
// src/lib/supabase/server.ts
/** Cookie-based client for the signed-in admin's session (publishable key, RLS applies). */
export async function sessionClient() {
  const cookieStore = await cookies();
  return createServerClient(supabaseUrl, supabasePublishableKey, { cookies: { getAll: ..., setAll: ... } });
}
```

- `sessionClient` শুধু **কে login করা** সেটা জানার জন্য (sign in, sign out, claims পড়া)।
- `serviceClient` admin check পার হওয়ার পরে সব data-র কাজ করে।
- দুটো file-ই `import "server-only"` দিয়ে শুরু: client component থেকে import করলে build error, তাই secret key browser bundle-এ যেতে পারে না।

## Sign in

```ts
// src/app/admin/actions.ts
const { data, error } = await supabase.auth.signInWithPassword({ email, password });
if (error || !data.user) return { error: "ইমেইল বা পাসওয়ার্ড ভুল।", email };
if (!isAdminEmail(data.user.email)) {
  await supabase.auth.signOut();
  return { error: "এই অ্যাকাউন্টের অ্যাডমিন অ্যাক্সেস নেই।", email };
}
redirect("/admin");
```

Valid Supabase user হওয়াই যথেষ্ট না। Email-কে `ADMIN_EMAILS` (comma দিয়ে আলাদা env var)-এ থাকতে হবে। না থাকলে সাথে সাথে sign out।

## Allowlist check

```ts
// src/lib/admin-auth.ts
export async function getAdmin(): Promise<string | null> {
  await connection();
  if (!supabaseConfigured) return null;
  const supabase = await sessionClient();
  const { data } = await supabase.auth.getClaims();
  const email = data?.claims?.email as string | undefined;
  return isAdminEmail(email) ? email! : null;
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin(): Promise<string> {
  const email = await getAdmin();
  if (!email) redirect("/admin/login");
  return email;
}
```

- `getClaims()` JWT verify করে, শুধু cookie পড়ে না।
- `await connection()` Next.js-কে বলে এটা per-request কাজ, তাই কখনো prerender বা cache হয় না।
- প্রতিটা admin server action `await requireAdmin()` দিয়ে শুরু। Server action public HTTP endpoint; button লুকানো security না।

## Proxy (Next.js 16-এর middleware)

```ts
// src/proxy.ts
// Keeps the admin's Supabase session cookies fresh. This is only an optimistic
// layer; every admin page and server action verifies the user again.
const { data } = await supabase.auth.getClaims();
const isLogin = request.nextUrl.pathname === "/admin/login";
if (!data?.claims && !isLogin) {
  return NextResponse.redirect(new URL("/admin/login", request.url));
}
...
export const config = { matcher: ["/admin/:path*"] };
```

- Next.js 16-এ `middleware.ts`-এর নাম বদলে `proxy.ts`।
- শুধু `/admin/*`-এ চলে, shop-এর কোনো খরচ নেই।
- Expired session cookie refresh করে (Server Component cookie লিখতে পারে না) আর logout করা visitor-কে আগেই ফিরিয়ে দেয়।
- Allowlist check করে না। সেটা `requireAdmin`-এর কাজ: defence in depth, proxy শুধু সুবিধা।

## Index না

`src/app/admin/layout.tsx`-এ `robots: { index: false, follow: false }`, তাই search engine admin skip করে।
