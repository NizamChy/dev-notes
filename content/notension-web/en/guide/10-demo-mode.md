---
title: "Demo mode: the site keeps working when the API is down"
summary: "A custom axios adapter that tries the network and falls back to sample data, a backend status machine, and the rule that writes never fall back twice."
---

The API runs on free/serverless tiers. A portfolio site that shows a blank page when the database sleeps is a bad first impression. So every request goes through one function that decides: network, or sample data.

## The adapter

Axios lets you replace the part that actually sends the request (`adapter`). Every client in `apiClient.ts` uses `adapter: demoAdapter`.

```ts
// apps/web/src/demo/demoAdapter.ts
const forced = isSampleDataForced();
let fallback = false;
if (isLiveRequest(service as string, path)) {
  if (!forced && !isBackendOffline()) {
    try {
      return await networkAdapter(config);      // the real axios fetch/xhr adapter
    } catch (error) {
      if (!isOutage(error, method)) throw error;
      markBackendOffline();
    }
  }
  fallback = true;
}
// ...then find a matching route in DEMO_ROUTES and answer from sample data
```

- Components and hooks don't know demo mode exists. Same `apiGet`, same response shape.
- Demo routes live in `src/demo/modules/`, matched by service + method + path (with `:param` segments).
- Answers come back with a small fake latency (250 ms) so loading states still show.

## When is it an outage?

```ts
// A read is retried from demo data on any server failure. A write
// only when it surely never reached the API, so an order is never placed twice.
const isOutage = (error: unknown, method: string) => {
  if (axios.isCancel(error)) return false;
  const { code, response } = (error ?? {}) as Partial<AxiosError>;
  if (code === AxiosError.ERR_CANCELED) return false;
  const status = response?.status;
  if (method === "GET") return !status || status >= 500;
  return status ? [502, 503].includes(status) : code === AxiosError.ERR_NETWORK;
};
```

This is the most important detail:

- **GET**: no response or any 5xx → fall back. Reading twice is harmless.
- **POST/PUT**: a 500 might mean the order *was* saved and then something failed. Falling back would show a fake success, and a retry could place it twice. So writes fall back only on 502/503 (the gateway never reached the app) or a pure network error.
- A 4xx is never an outage: it's a real answer ("wrong code", "store closed") and must reach the user.

## Backend status

```ts
// apps/web/src/demo/backendStatus.ts
//   "unknown" : not checked yet (requests still go to the API)
//   "online"  : the API answers
//   "offline" : a request or the health check failed; demo data is shown
//   "back"    : the API answers again; the banner offers a reload
const HEALTH_URL = "/api-proxy/health/health";
const RECHECK_MS = 60 * 1000;
```

- Once offline, a banner tells the visitor they're seeing sample data, and the API is re-checked every minute. When it answers, the banner offers a reload (instead of silently mixing real and fake data).
- Listeners (`subscribeBackendStatus`) let React components re-render on change.
- Sign-in and favourites wait for the real API during an outage: they need a real account.
- A **Live / Demo** switch on the home page can force sample data on purpose (saved in localStorage as `notension-sample-data`). Switching clears the cart and sign-in, because ids from one world don't exist in the other.

## Same data in both worlds

The API's seed (`apps/api/src/seed/`) loads the same sample data into Postgres, and the parity tests check that the API and demo mode return the same bodies. Images are served from `public/demo/` in both cases.
