---
title: "Keyset pagination আর infinite scroll"
summary: "OFFSET এর বদলে opaque (createdAt, id) cursor; web এ useInfiniteQuery আর IntersectionObserver sentinel।"
---

## OFFSET কেন না

`OFFSET 10000 LIMIT 10` database কে 10 000 row পড়ে ফেলে দিতে বলে। আর scroll করার সময় নতুন post এলে প্রতিটা offset সরে যায়, তাই duplicate দেখো বা post বাদ পড়ে।

Keyset pagination বলে "শেষ যে row দেখেছি, তার **চেয়ে পুরনো** row দাও":

```sql
AND (created_at, id) < ($cursorCreatedAt, $cursorId::uuid)
```

Row comparison `(created_at, id) < (...)` index এর order `created_at DESC, id DESC` এর সাথে মেলে, তাই database সোজা ওই জায়গায় লাফ দেয়। দুইটা post এর timestamp এক হলে `id` tie-breaker।

## Cursor opaque

```ts
// apps/api/src/lib/cursor.ts
export function encodeCursor(item: { createdAt: Date; id: string }): string {
  return Buffer.from(JSON.stringify({ t: item.createdAt.toISOString(), id: item.id })).toString(
    "base64url",
  );
}
```

Client শুধু `nextCursor` ফেরত পাঠায়। Decode এ zod check করে `t` ISO datetime আর `id` UUID; অন্য কিছু হলে `400 Invalid cursor`, তাই বানানো cursor query ভাঙতে পারে না।

Page response সব সময় `{ items, nextCursor }`, শেষ page এ `nextCursor: null`। Comment, reply, liker আর notification এ একই pattern। Like এর আলাদা id নেই, তাই liker cursor এ `userId` tie-breaker।

Limit ও validate হয়: feed এ `limitSchema(10, 30)` মানে default 10, max 30।

## Web: useInfiniteQuery

```ts
// apps/web/src/hooks/use-feed.ts
export function useFeed(scope: FeedScope) {
  return useInfiniteQuery({
    queryKey: feedKey(scope),
    queryFn: ({ pageParam }) => api.feed(scope, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}
```

`getNextPageParam` `null` দিলে `hasNextPage` false হয়। `scope` হয় `"all"` ("For you") বা `"following"`, তাই প্রতিটা tab এর আলাদা cache entry।

## Sentinel

```ts
// apps/web/src/components/feed/post-list.tsx
const io = new IntersectionObserver(
  (entries) => {
    if (entries[0]?.isIntersecting && !isFetchingNextPage) fetchNextPage();
  },
  { rootMargin: "800px 0px" },
);
```

শেষ post এর পরে একটা খালি `div`। `rootMargin: "800px"` user শেষে পৌঁছানোর 800 px আগে load শুরু করে, তাই scroll অশেষ মনে হয়। `!isFetchingNextPage` double request আটকায়। Effect cleanup এ observer disconnect। Fallback হিসেবে একটা "Load more" button ও আছে।

## Cache key

সব post list `["posts", ...]` এর নিচে (`["posts","feed","all"]`, `["posts","search",q]`)। একটা `setQueriesData({ queryKey: ["posts"] })` একটা post কে সব জায়গায় update করে: দুইটা feed আর search result।
