---
title: "Demo mode: API বন্ধ থাকলেও site চলে"
summary: "একটা custom axios adapter যে network try করে আর sample data-তে ফিরে যায়, একটা backend status machine, আর write কখনো দুবার না হওয়ার নিয়ম।"
---

API free/serverless tier-এ চলে। Database ঘুমিয়ে থাকলে ফাঁকা page দেখানো portfolio site-এর প্রথম impression খারাপ করে। তাই প্রতিটা request একটা function-এর মধ্যে দিয়ে যায় যেটা ঠিক করে: network, নাকি sample data।

## Adapter

Axios-এ request আসলে যে অংশ পাঠায় (`adapter`), সেটা বদলানো যায়। `apiClient.ts`-এর প্রতিটা client `adapter: demoAdapter` ব্যবহার করে।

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

- Component আর hook জানে না demo mode আছে। একই `apiGet`, একই response shape।
- Demo route থাকে `src/demo/modules/`-এ, service + method + path (`:param` segment সহ) দিয়ে match হয়।
- Answer আসে একটু নকল দেরি (250 ms) সহ, যাতে loading state-ও দেখা যায়।

## কখন outage?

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

সবচেয়ে জরুরি detail এটা:

- **GET**: response নেই বা যে কোনো 5xx → fallback। দুবার পড়ায় ক্ষতি নেই।
- **POST/PUT**: 500 মানে হতে পারে order *save হয়ে গেছে* তারপর কিছু ভেঙেছে। Fallback করলে নকল success দেখাবে, আর retry-তে দুবার order হতে পারে। তাই write fallback হয় শুধু 502/503 (gateway app পর্যন্ত পৌঁছায়নি) বা pure network error-এ।
- 4xx কখনো outage না: এটা আসল উত্তর ("wrong code", "store closed"), user-এর কাছে পৌঁছাতে হবে।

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

- Offline হলে একটা banner বলে sample data দেখানো হচ্ছে, আর প্রতি মিনিটে API আবার check হয়। উত্তর দিলে banner reload করতে বলে (চুপচাপ আসল আর নকল data মেশানো না)।
- Listener (`subscribeBackendStatus`) দিয়ে React component বদলালে re-render করে।
- Outage-এর সময় sign-in আর favourites আসল API-র জন্য অপেক্ষা করে: এগুলোতে আসল account লাগে।
- Home page-এর **Live / Demo** switch ইচ্ছা করে sample data চালু করতে পারে (localStorage-এ `notension-sample-data`)। Switch করলে cart আর sign-in মুছে যায়, কারণ এক জগতের id আরেক জগতে নেই।

## দুই জগতে একই data

API-র seed (`apps/api/src/seed/`) একই sample data Postgres-এ load করে, আর parity test check করে API আর demo mode একই body দেয়। দুই জায়গায় image আসে `public/demo/` থেকে।
