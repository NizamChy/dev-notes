---
title: "Demo mode: API bondho thakleo site chole"
summary: "Ekta custom axios adapter je network try kore ar sample data te fire jay, ekta backend status machine, ar write kokhono duibar na howar niyom."
---

API free/serverless tier e chole. Database ghumiye thakle faka page dekhano portfolio site er prothom impression kharap kore. Tai protita request ekta function er moddhe diye jay jeta thik kore: network, naki sample data.

## Adapter

Axios e request ashole je ongsho pathay (`adapter`), sheta bodlano jay. `apiClient.ts` er protita client `adapter: demoAdapter` use kore.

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

- Component ar hook jane na demo mode ache. Eki `apiGet`, eki response shape.
- Demo route thake `src/demo/modules/` e, service + method + path (`:param` segment shoho) diye match hoy.
- Answer ashe ektu nokol deri (250 ms) shoho, jate loading state o dekha jay.

## Kokhon outage?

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

Shobcheye joruri detail eta:

- **GET**: response nai ba je kono 5xx → fallback. Duibar pora te khoti nai.
- **POST/PUT**: 500 mane hote pare order *save hoye geche* tarpor kichu bhengeche. Fallback korle nokol success dekhabe, ar retry te duibar order hote pare. Tai write fallback hoy shudhu 502/503 (gateway app porjonto pouchayni) ba pure network error e.
- 4xx kokhono outage na: eta ashol uttor ("wrong code", "store closed"), user er kache pouchate hobe.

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

- Offline hole ekta banner bole sample data dekhano hocche, ar protita minute e API abar check hoy. Uttor dile banner reload korte bole (chupchap ashol ar nokol data mishano na).
- Listener (`subscribeBackendStatus`) diye React component bodlay re-render kore.
- Outage er shomoy sign-in ar favourites ashol API er jonno wait kore: egulo te ashol account lage.
- Home page er **Live / Demo** switch iccha kore sample data chalu korte pare (localStorage e `notension-sample-data`). Switch korle cart ar sign-in muche jay, karon ek jogot er id arek jogot e nai.

## Dui jogot e eki data

API er seed (`apps/api/src/seed/`) eki sample data Postgres e load kore, ar parity test check kore API ar demo mode eki body dey. Duijaygay image ashe `public/demo/` theke.
