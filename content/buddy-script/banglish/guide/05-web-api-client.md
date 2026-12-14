---
title: "Web API client: 401 e chupchap refresh"
summary: "Ekta fetch wrapper; ekshathe onek 401 ekta refresh call share kore; session sotti gele /login e hard redirect."
---

Web app e Axios nai. `apps/web/src/lib/api.ts` e ekta `request()` function ar protita endpoint er jonno ekta method shoho `api` object.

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

1. Request `401 TOKEN_EXPIRED` pay (15 minute er JWT shesh).
2. `/api/auth/refresh` call; browser nijei `bs_rt` cookie pathay.
3. Success: notun cookie set, ashol request **ekbar** abar (`retry = false`).
4. Fail: `onSessionLost()` `window.location.href = "/login?next=..."` kore. Iccha kore hard navigation, jate purono session er memory te thaka shob state muche jay.

Credential endpoint gulo bad, na hole bhul password e refresh loop hoto.

## Onek 401 er jonno ekta refresh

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

Feed, unread count ar suggestion ekshathe fail korle, shobai **ekoi** promise er jonno wait kore. Eta na thakle tinta refresh call race korto; rotation er karone ditiyo ta already-revoked token pathato. (Multi-tab case server er 10 sec grace window samlay.)

## Error ekta class

OK na howa response `ApiError(status, code, message, details)` hoy. Hook `err.message` toast e dekhay; form `details[].path` diye field e error boshate pare.

## Relative `/api` e fetch keno

Section 1 er rewrite er karone client shudhu relative path jane. Client e base URL env var nai, CORS preflight nai, ar `credentials: "same-origin"` diye cookie jay.
