---
title: "Keyset pagination and infinite scroll"
summary: "Opaque (createdAt, id) cursor instead of OFFSET; useInfiniteQuery plus an IntersectionObserver sentinel on the web."
---

## Why not OFFSET

`OFFSET 10000 LIMIT 10` makes the database read and throw away 10 000 rows. And if new posts arrive while you scroll, every offset shifts, so you see duplicates or skip posts.

Keyset pagination says "give me rows **older than** the last one I saw":

```sql
AND (created_at, id) < ($cursorCreatedAt, $cursorId::uuid)
```

The row comparison `(created_at, id) < (...)` matches the index order `created_at DESC, id DESC`, so the database jumps straight to that point. `id` is the tie-breaker when two posts share a timestamp.

## The cursor is opaque

```ts
// apps/api/src/lib/cursor.ts
export function encodeCursor(item: { createdAt: Date; id: string }): string {
  return Buffer.from(JSON.stringify({ t: item.createdAt.toISOString(), id: item.id })).toString(
    "base64url",
  );
}
```

The client just sends back `nextCursor`. On decode, zod checks `t` is an ISO datetime and `id` is a UUID; anything else is `400 Invalid cursor`, so a crafted cursor can't break the query.

The page response is always `{ items, nextCursor }`, with `nextCursor: null` on the last page. The same pattern is used for comments, replies, likers and notifications. Likes have no surrogate id, so the likers cursor uses `userId` as the tie-breaker.

Limits are validated too: `limitSchema(10, 30)` for the feed means default 10, max 30.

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

`getNextPageParam` returning `null` sets `hasNextPage` to false. `scope` is `"all"` ("For you") or `"following"`, so each tab has its own cache entry.

## The sentinel

```ts
// apps/web/src/components/feed/post-list.tsx
const io = new IntersectionObserver(
  (entries) => {
    if (entries[0]?.isIntersecting && !isFetchingNextPage) fetchNextPage();
  },
  { rootMargin: "800px 0px" },
);
```

An empty `div` sits after the last post. `rootMargin: "800px"` starts loading 800 px before the user reaches the end, so scrolling feels endless. `!isFetchingNextPage` avoids double requests. The observer is disconnected in the effect cleanup. A "load more" button exists as a fallback.

## Cache keys

All post lists live under `["posts", ...]` (`["posts","feed","all"]`, `["posts","search",q]`). One `setQueriesData({ queryKey: ["posts"] })` updates a post everywhere it is shown: both feeds and search results.
