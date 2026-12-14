---
title: "Data fetching: Server Components and TanStack Query"
summary: "Public pages render on the server (SEO), the dashboard uses TanStack Query on the client. On a 401, refresh once and retry."
---

## Two paths

| | Public page (`/events`, `/events/[slug]`) | Dashboard, checkout |
| --- | --- | --- |
| Where it runs | Server Component | Client Component |
| How | `serverGet()` → straight to Express | `api()` → `/api/*` rewrite |
| Why | SEO: Google sees the events in the HTML | User-specific, needs the cookie, lots of mutations |

## On the server: serverGet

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

- `import "server-only"`: if it's imported into a client component by mistake, the build fails. `BACKEND_URL` doesn't leak to the browser.
- `cache: "no-store"`: showing old seat counts and prices is not acceptable.
- If the API is down, it returns `null`, and the page shows "Couldn't load events" instead of crashing.
- Filters and page are in the URL (`?category=MUSIC&page=2`). Links can be shared, the back button works, and it renders on the server.

## On the client: the api() wrapper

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
    if (await refreshSession()) res = await doFetch();   // refresh once, retry once
    else onSessionExpired?.();                           // send to the login page
  }
  ...
}
```

**Single flight:** opening the dashboard, 5 queries got a 401 at the same time. If each refreshed separately, the first would rotate R1, the other 4 would send the revoked R1, and reuse detection (section 5) would close all of the user's sessions! With `refreshing ??=`, everyone waits for **one** promise.

Auth calls like login/logout use `noRefresh: true`, otherwise a 401 from a wrong password would try a refresh.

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

- `staleTime: 30s`: if the same data is needed again within 30 seconds, it doesn't go to the network.
- `retry`: there's no point retrying a 4xx (401, 403, 404) again and again, so it only retries on network/5xx errors.
- QueryClient is in `useState(() => new QueryClient())`. Calling `new` in the component body would create a new cache on every render.

## Shared query key

```ts
export const bookingQuery = (id: string) =>
  queryOptions({
    queryKey: ["bookings", "detail", id],
    queryFn: () => apiGet<{ booking: Booking }>(`/bookings/${id}`).then((r) => r.booking),
  });
```

The checkout page and the booking detail page both use this function. If the same key sometimes held `{ booking }` and sometimes `booking`, one page would read the other's cache and crash. `queryOptions()` ties the key and the data type together.

## Clearing the cache when the account changes

```ts
const startSession = (user: User) => {
  queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "auth" });
  queryClient.setQueryData(ME_KEY, user);
};
```

An admin logged out and logged in as a user. Without clearing the cache, the admin's order list would show for a while. On logout, `queryClient.clear()`.
