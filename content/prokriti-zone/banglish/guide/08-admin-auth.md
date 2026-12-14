---
title: "Admin login: Supabase Auth + email allowlist"
summary: "Duita Supabase client, session refresh kora proxy, ar protita page ar action er shurute requireAdmin()."
---

## Duita client, duita kaj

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

- `sessionClient` shudhu **ke login kora** ta janar jonno (sign in, sign out, claims pora).
- `serviceClient` admin check paar howar pore shob data er kaj kore.
- Duita file i `import "server-only"` diye shuru: client component theke import korle build error, tai secret key browser bundle e jete pare na.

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

Valid Supabase user hoyai jothesto na. Email ke `ADMIN_EMAILS` (comma diye alada env var) e thakte hobe. Na thakle shathe shathe sign out.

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

- `getClaims()` JWT verify kore, shudhu cookie pore na.
- `await connection()` Next.js ke bole eta per-request kaj, tai kokhono prerender ba cache hoy na.
- Protita admin server action `await requireAdmin()` diye shuru. Server action public HTTP endpoint; button lukano security na.

## Proxy (Next.js 16 er middleware)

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

- Next.js 16 e `middleware.ts` er naam bodle `proxy.ts`.
- Shudhu `/admin/*` e chole, shop er kono khoroch nai.
- Expired session cookie refresh kore (Server Component cookie likhte pare na) ar logout kora visitor ke age bhagiye dey.
- Allowlist check kore na. Seta `requireAdmin` er kaj: defence in depth, proxy shudhu shubidha.

## Index na

`src/app/admin/layout.tsx` e `robots: { index: false, follow: false }`, tai search engine admin skip kore.
