---
title: "Keyset pagination ar infinite scroll"
summary: "OFFSET er bodole opaque (createdAt, id) cursor; web e useInfiniteQuery ar IntersectionObserver sentinel."
---

## OFFSET keno na

`OFFSET 10000 LIMIT 10` database ke 10 000 row pore fele dite bole. Ar scroll korar shomoy notun post ashle protita offset shore jay, tai duplicate dekho ba post baad pore.

Keyset pagination bole "shesh je row dekhechi, tar **cheye purono** row dao":

```sql
AND (created_at, id) < ($cursorCreatedAt, $cursorId::uuid)
```

Row comparison `(created_at, id) < (...)` index er order `created_at DESC, id DESC` er sathe mile, tai database shoja oi jaygay laph dey. Duita post er timestamp ek hole `id` tie-breaker.

## Cursor opaque

```ts
// apps/api/src/lib/cursor.ts
export function encodeCursor(item: { createdAt: Date; id: string }): string {
  return Buffer.from(JSON.stringify({ t: item.createdAt.toISOString(), id: item.id })).toString(
    "base64url",
  );
}
```

Client shudhu `nextCursor` ferot pathay. Decode e zod check kore `t` ISO datetime ar `id` UUID; onno kichu hole `400 Invalid cursor`, tai banano cursor query bhangte pare na.

Page response shob shomoy `{ items, nextCursor }`, shesh page e `nextCursor: null`. Comment, reply, liker ar notification e ekoi pattern. Like er alada id nai, tai liker cursor e `userId` tie-breaker.

Limit o validate hoy: feed e `limitSchema(10, 30)` mane default 10, max 30.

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

`getNextPageParam` `null` dile `hasNextPage` false hoy. `scope` hoy `"all"` ("For you") ba `"following"`, tai protita tab er alada cache entry.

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

Shesh post er pore ekta khali `div`. `rootMargin: "800px"` user shesh e pouchhanor 800 px age load shuru kore, tai scroll ashesh mone hoy. `!isFetchingNextPage` double request atkay. Effect cleanup e observer disconnect. Fallback hishebe ekta "Load more" button-o ache.

## Cache key

Shob post list `["posts", ...]` er niche (`["posts","feed","all"]`, `["posts","search",q]`). Ekta `setQueriesData({ queryKey: ["posts"] })` ekta post ke shob jaygay update kore: duita feed ar search result.
