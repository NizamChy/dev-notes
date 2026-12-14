---
title: "Data fetching: Server Component আর TanStack Query"
summary: "Public page server এ render (SEO), dashboard client এ TanStack Query দিয়ে। 401 হলে একবার refresh করে retry।"
---

## দুইটা রাস্তা

| | Public page (`/events`, `/events/[slug]`) | Dashboard, checkout |
| --- | --- | --- |
| কোথায় চলে | Server Component | Client Component |
| কীভাবে | `serverGet()` → Express এ সরাসরি | `api()` → `/api/*` rewrite |
| কেন | SEO: Google HTML এ event দেখে | User-specific, cookie লাগে, mutation অনেক |

## Server এ: serverGet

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

- `import "server-only"`: ভুল করে client component এ import করলে build fail। `BACKEND_URL` browser এ leak হয় না।
- `cache: "no-store"`: seat count আর দাম পুরনো দেখানো চলবে না।
- API down থাকলে `null`, আর page crash না করে "Couldn't load events" দেখায়।
- Filter আর page URL এ (`?category=MUSIC&page=2`)। Link share করা যায়, back button কাজ করে, আর server এ render হয়।

## Client এ: api() wrapper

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
    if (await refreshSession()) res = await doFetch();   // একবার refresh, একবার retry
    else onSessionExpired?.();                           // login page এ পাঠাও
  }
  ...
}
```

**Single flight:** dashboard খুললে 5 টা query একসাথে 401 পেল। প্রতিটা আলাদা refresh করলে প্রথমটা R1 কে rotate করবে, বাকি 4 টা বাতিল R1 পাঠাবে, আর reuse detection (section 5) user এর সব session বন্ধ করে দেবে! `refreshing ??=` দিয়ে সবাই **একটা** promise এর জন্য অপেক্ষা করে।

Login/logout এর মতো auth call এ `noRefresh: true`, নয়তো ভুল password এ 401 পেলে refresh এর চেষ্টা করত।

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

- `staleTime: 30s`: 30 second এর মধ্যে একই data আবার দরকার হলে network এ যায় না।
- `retry`: 4xx (401, 403, 404) বার বার try করে লাভ নেই, শুধু network/5xx error এ retry।
- QueryClient `useState(() => new QueryClient())` এ। Component body তে `new` করলে প্রতিটা render এ নতুন cache হতো।

## Shared query key

```ts
export const bookingQuery = (id: string) =>
  queryOptions({
    queryKey: ["bookings", "detail", id],
    queryFn: () => apiGet<{ booking: Booking }>(`/bookings/${id}`).then((r) => r.booking),
  });
```

Checkout page আর booking detail page দুইজনই এই function use করে। একই key তে কখনো `{ booking }` আর কখনো `booking` থাকলে এক page আরেক page এর cache পড়ে crash করত। `queryOptions()` key আর data type একসাথে বেঁধে রাখে।

## Account বদলালে cache clear

```ts
const startSession = (user: User) => {
  queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "auth" });
  queryClient.setQueryData(ME_KEY, user);
};
```

Admin logout করে user হিসেবে login করল। Cache clear না করলে কিছুক্ষণ admin এর order list দেখাত। Logout এ `queryClient.clear()`।
