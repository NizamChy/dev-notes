---
title: "Request er poth: browser → /api-proxy → Hono → Postgres"
summary: "Ekta click kivabe SQL query hoy, frontend keno nijer domain ei call kore, ar demo mode pothe kothay boshe."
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

## Proxy rewrite keno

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

Login session ta API er set kora ekta **HTTP-only cookie**. Browser jodi shorashori `notension-api.vercel.app` e call korto, cookie ta hoto **third-party**, ar browser gula eta beshi beshi block kore. Web app er nijer domain er `/api-proxy/...` diye gele cookie **first-party** hoy. Bonus: browser er CORS preflight lage na.

`:service` ongsho (`grocery`, `user`, `food` ...) rewrite e bad pore jay. Eta shudhu ache jate frontend (ar demo mode) base URL dekhe service alada korte pare.

## Service onujayi base URL

```ts
// apps/web/src/api-endpoints/env.ts
const base = (value: string | undefined, service: string) =>
  isLiveService(service.toUpperCase())
    ? proxyBase(service)
    : value || `https://${service}.demo.invalid`;
```

- Notun API je service implement kore ("live"), se pay `/api-proxy/<service>`.
- Na hole purono env URL, othoba ekta `.invalid` placeholder host jeta kokhono resolve hoy na. Demo mode oi base URL dekhei request match kore, tai env var chara fresh clone o chole.

## Protita base URL er jonno ekta axios instance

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

- `Map` e cache, protita hook e protita render e notun instance na.
- `withCredentials: true`, jate session cookie shathe jay.
- **15 s timeout** jhule thaka request ke fail koray, tai loading flag reset kora protita `.catch` ashole chole.
- Custom `adapter` holo demo mode er hook point (demo mode section dekho).
