---
title: "Request-এর পথ: browser → /api-proxy → Hono → Postgres"
summary: "একটা click কীভাবে SQL query হয়, frontend কেন নিজের domain-এই call করে, আর demo mode পথে কোথায় বসে।"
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

## Proxy rewrite কেন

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

Login session টা API-র set করা একটা **HTTP-only cookie**। Browser যদি সরাসরি `notension-api.vercel.app`-এ call করত, cookie টা হতো **third-party**, আর browser গুলো এটা বেশি বেশি block করে। Web app-এর নিজের domain-এর `/api-proxy/...` দিয়ে গেলে cookie **first-party** হয়। Bonus: browser-এর CORS preflight লাগে না।

`:service` অংশ (`grocery`, `user`, `food` ...) rewrite-এ বাদ পড়ে যায়। এটা শুধু আছে যাতে frontend (আর demo mode) base URL দেখে service আলাদা করতে পারে।

## Service অনুযায়ী base URL

```ts
// apps/web/src/api-endpoints/env.ts
const base = (value: string | undefined, service: string) =>
  isLiveService(service.toUpperCase())
    ? proxyBase(service)
    : value || `https://${service}.demo.invalid`;
```

- নতুন API যে service implement করে ("live"), সে পায় `/api-proxy/<service>`।
- না হলে পুরোনো env URL, অথবা একটা `.invalid` placeholder host যেটা কখনো resolve হয় না। Demo mode ওই base URL দেখেই request match করে, তাই env var ছাড়া fresh clone-ও চলে।

## প্রতিটা base URL-এর জন্য একটা axios instance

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

- `Map`-এ cache, প্রতিটা hook-এ প্রতিটা render-এ নতুন instance না।
- `withCredentials: true`, যাতে session cookie সাথে যায়।
- **15 s timeout** ঝুলে থাকা request-কে fail করায়, তাই loading flag reset করা প্রতিটা `.catch` আসলেই চলে।
- Custom `adapter` হলো demo mode-এর hook point (demo mode section দেখো)।
