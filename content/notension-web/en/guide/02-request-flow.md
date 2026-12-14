---
title: "Request flow: browser → /api-proxy → Hono → Postgres"
summary: "How one click becomes a SQL query, why the frontend calls its own domain, and where demo mode sits in the path."
---

```text
Component
  → hook (TanStack Query)             src/hooks/grocery/useGroceryStores.ts
  → typed function                    src/lib/api/grocery.ts  (getNearestStores)
  → apiPost(service, path, body, schema)   src/lib/api/request.ts
  → axios instance per base URL       src/lib/apiClient.ts
  → demoAdapter (network or demo data) src/demo/demoAdapter.ts
  → /api-proxy/grocery/...            Next.js rewrite (next.config.mjs)
  → Hono app on Vercel                apps/api/src/app.ts
  → Drizzle → Postgres + PostGIS (Neon)
```

## Why a proxy rewrite

```js
// apps/web/next.config.mjs
const API_PROXY_TARGET = (
  process.env.API_PROXY_TARGET ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:4000"
    : "https://notension-api.vercel.app")
).replace(/\/+$/, "");
...
{ source: "/api-proxy/:service/:path*", destination: `${API_PROXY_TARGET}/:path*` },
```

The login session is an **HTTP-only cookie** set by the API. If the browser called `notension-api.vercel.app` directly, that cookie would be a **third-party** cookie, and browsers increasingly block those. Going through `/api-proxy/...` on the web app's own domain makes it **first-party**. Bonus: no CORS preflight for the browser.

The `:service` part (`grocery`, `user`, `food` ...) is dropped by the rewrite. It only exists so the frontend (and demo mode) can tell services apart by base URL.

## Base URLs per service

```ts
// apps/web/src/api-endpoints/env.ts
const base = (value: string | undefined, service: string) =>
  isLiveService(service.toUpperCase())
    ? proxyBase(service)
    : value || `https://${service}.demo.invalid`;
```

- A service that the new API implements ("live") gets `/api-proxy/<service>`.
- Otherwise the old env URL, or a placeholder `.invalid` host that never resolves. Demo mode still matches requests by that base URL, so a fresh clone with no env vars still works.

## One axios instance per base URL

```ts
// apps/web/src/lib/apiClient.ts
const clients = new Map<string, AxiosInstance>();
export const getApiClient = (baseURL: string): AxiosInstance => {
  if (!clients.has(baseURL)) {
    clients.set(baseURL, axios.create({
      baseURL,
      withCredentials: true,
      timeout: DEFAULT_TIMEOUT_MS,   // 15000
      adapter: demoAdapter,
      ...
```

- Cached in a `Map`, instead of a new instance in every hook on every render.
- `withCredentials: true` so the session cookie goes along.
- The **15 s timeout** makes hanging requests fail, so every `.catch` that resets a loading flag actually runs.
- The custom `adapter` is the hook point for demo mode (see the demo mode section).
