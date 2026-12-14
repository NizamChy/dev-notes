---
title: "Web API client: silent refresh on 401"
summary: "One fetch wrapper; concurrent 401s share one refresh call; hard redirect to /login if the session is really gone."
---

The web app has no Axios. `apps/web/src/lib/api.ts` has one `request()` function and an `api` object with a method per endpoint.

```ts
// apps/web/src/lib/api.ts
const res = await fetch(`/api${path}`, { ...init, headers, credentials: "same-origin" });

const isCredentialCall = /^\/auth\/(login|register|refresh|logout)/.test(path);
if (res.status === 401 && retry && !isCredentialCall) {
  const body = await res.clone().json().catch(() => null);
  if (body?.error?.code === "TOKEN_EXPIRED" || body?.error?.code === "UNAUTHORIZED") {
    if (await refreshSession()) return request<T>(path, init, false);
    onSessionLost();
  }
}
```

Flow:

1. Request fails with `401 TOKEN_EXPIRED` (the 15-minute JWT ran out).
2. Call `/api/auth/refresh`; the browser sends the `bs_rt` cookie automatically.
3. Success: new cookies are set, retry the original request **once** (`retry = false`).
4. Failure: `onSessionLost()` does `window.location.href = "/login?next=..."`. A hard navigation on purpose, so all in-memory state of the old session is dropped.

The credential endpoints are excluded, otherwise a wrong password would trigger a refresh loop.

## One refresh for many 401s

```ts
// apps/web/src/lib/api.ts
// Concurrent 401s share a single refresh call.
let refreshing: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST", credentials: "same-origin" })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => {
      setTimeout(() => (refreshing = null), 0);
    });
  return refreshing;
}
```

When the feed, the unread count and the suggestions all fail at once, they all await the **same** promise. Without this, three refresh calls would race; with rotation, the second would present an already-revoked token. (The server's 10-second grace window covers the multi-tab case.)

## Errors as a class

Non-OK responses become `ApiError(status, code, message, details)`. Hooks show `err.message` in a toast; forms can map `details[].path` to fields.

## Why fetch to a relative `/api`

Because of the rewrite in section 1, the client only knows relative paths. No base URL env var on the client, no CORS preflight, and cookies flow with `credentials: "same-origin"`.
