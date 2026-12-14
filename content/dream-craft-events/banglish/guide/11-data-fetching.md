---
title: "Data fetching: Server Component ar TanStack Query"
summary: "Public page server e render (SEO), dashboard client e TanStack Query diye. 401 hole ekbar refresh kore retry."
---

## Duita rasta

| | Public page (`/events`, `/events/[slug]`) | Dashboard, checkout |
| --- | --- | --- |
| Kothay chole | Server Component | Client Component |
| Kivabe | `serverGet()` → Express e shorashori | `api()` → `/api/*` rewrite |
| Keno | SEO: Google HTML e event dekhe | User-specific, cookie lage, mutation onek |

## Server e: serverGet

```ts
import "server-only";

export async function serverGet<T>(path: string, query?: Record<string, ...>): Promise<T | null> {
  try {
    const res = await fetch(`${BACKEND_URL}/api${path}?${qs}`, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch { return null; }
}

// app/(site)/events/page.tsx
export default async function EventsPage({ searchParams }: PageProps<"/events">) {
  const sp = await searchParams;
  const data = await serverGet<Paginated<EventItem>>("/events", { category, page, limit: 9 });
  ...
}
```

- `import "server-only"`: bhul kore client component e import korle build fail. `BACKEND_URL` browser e leak hoy na.
- `cache: "no-store"`: seat count ar dam purono dekhano cholbe na.
- API down thakle `null`, ar page crash na kore "Couldn't load events" dekhay.
- Filter ar page URL e (`?category=MUSIC&page=2`). Link share kora jay, back button kaj kore, ar server e render hoy.

## Client e: api() wrapper

```ts
let refreshing: Promise<boolean> | null = null;

function refreshSession() {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST", credentials: "include" })
    .then((r) => r.ok).catch(() => false)
    .finally(() => { setTimeout(() => (refreshing = null), 0); });
  return refreshing;
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let res = await doFetch();
  if (res.status === 401 && !options.noRefresh) {
    if (await refreshSession()) res = await doFetch();   // ekbar refresh, ekbar retry
    else onSessionExpired?.();                           // login page e pathao
  }
  ...
}
```

**Single flight:** dashboard khulle 5 ta query eksathe 401 pelo. Protita alada refresh korle prothom ta R1 ke rotate korbe, baki 4 ta batil R1 pathabe, ar reuse detection (section 5) user er shob session bondho kore dibe! `refreshing ??=` diye shobai **ekta** promise er jonno opekkha kore.

Login/logout er moto auth call e `noRefresh: true`, noyto bhul password e 401 pele refresh er chesta korto.

## TanStack Query

```ts
new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
    },
  },
});
```

- `staleTime: 30s`: 30 second er moddhe eki data abar dorkar hole network e jay na.
- `retry`: 4xx (401, 403, 404) bar bar try kore labh nai, shudhu network/5xx error e retry.
- QueryClient `useState(() => new QueryClient())` e. Component body te `new` korle protita render e notun cache hoto.

## Shared query key

```ts
export const bookingQuery = (id: string) =>
  queryOptions({
    queryKey: ["bookings", "detail", id],
    queryFn: () => apiGet<{ booking: Booking }>(`/bookings/${id}`).then((r) => r.booking),
  });
```

Checkout page ar booking detail page duijon ei function use kore. Eki key te kokhono `{ booking }` ar kokhono `booking` thakle ek page arek page er cache pore crash korto. `queryOptions()` key ar data type eksathe bendhe rakhe.

## Account bodlale cache clear

```ts
const startSession = (user: User) => {
  queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "auth" });
  queryClient.setQueryData(ME_KEY, user);
};
```

Admin logout kore user hishebe login korlo. Cache clear na korle kichukkhon admin er order list dekhato. Logout e `queryClient.clear()`.
