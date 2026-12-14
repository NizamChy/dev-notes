---
title: "Admin login: Supabase Auth + email allowlist"
summary: "Two Supabase clients, a proxy that refreshes the session, and requireAdmin() at the top of every page and action."
---

## Two clients, two jobs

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

- `sessionClient` is only used for **who is logged in** (sign in, sign out, read claims).
- `serviceClient` does all the data work, after the admin check passes.
- Both files start with `import "server-only"`: importing them from a client component is a build error, so the secret key can't end up in the browser bundle.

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

A valid Supabase user is not enough. The email must be in `ADMIN_EMAILS` (a comma-separated env var). If not, the session is signed out at once.

## The allowlist check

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

- `getClaims()` verifies the JWT, not just reads the cookie.
- `await connection()` tells Next.js this is per-request work, so it is never prerendered or cached.
- Every admin server action starts with `await requireAdmin()`. Server actions are public HTTP endpoints; hiding a button is not security.

## The proxy (Next.js 16's middleware)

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

- In Next.js 16 `middleware.ts` is renamed `proxy.ts`.
- It runs only on `/admin/*`, so the shop pays nothing for it.
- It refreshes expired session cookies (Server Components can't write cookies) and bounces logged-out visitors early.
- It doesn't check the allowlist. That is `requireAdmin`'s job: defence in depth, the proxy is a convenience.

## No indexing

`src/app/admin/layout.tsx` sets `robots: { index: false, follow: false }` so search engines skip the admin.
