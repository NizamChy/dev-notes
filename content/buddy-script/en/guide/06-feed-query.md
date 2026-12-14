---
title: "The feed query: UNION ALL instead of OR"
summary: "Public posts plus my private posts, two index-ordered branches merged, then hydrated in a fixed number of queries."
---

Rule: everyone sees all **public** posts, plus their own **private** posts, newest first.

The obvious query is `WHERE visibility = 'PUBLIC' OR author_id = me ORDER BY created_at DESC`. The problem: no single index is ordered for that `OR`, so Postgres may sort a huge set before taking 10 rows.

## Two branches, each walks its own index

```ts
// apps/api/src/modules/posts/posts.service.ts
const page = await prisma.$queryRaw<Array<{ id: string; created_at: Date }>>`
  SELECT id::text AS id, created_at FROM (
    (SELECT id, created_at FROM posts
      WHERE visibility = 'PUBLIC'::"Visibility" ${after}
      ORDER BY created_at DESC, id DESC LIMIT ${take})
    UNION ALL
    (SELECT id, created_at FROM posts
      WHERE author_id = ${viewer.id}::uuid AND visibility = 'PRIVATE'::"Visibility" ${after}
      ORDER BY created_at DESC, id DESC LIMIT ${take})
  ) feed
  ORDER BY created_at DESC, id DESC
  LIMIT ${take}`;
```

- Branch 1 uses the `(visibility, created_at DESC, id DESC)` index.
- Branch 2 uses `(author_id, visibility, created_at DESC, id DESC)`.
- Each is an index range scan that stops after `take` rows. Merging at most `2 × take` rows is cheap. A page costs the same with a thousand posts or a hundred million.
- `UNION ALL` (not `UNION`): the branches can't overlap (PUBLIC vs PRIVATE), so no dedupe step is needed.
- `take = limit + 1`: the extra row tells us whether there is a next page.

It's raw SQL, but still safe: `$queryRaw` with a tagged template turns `${...}` into bound parameters, not string concatenation.

## Hydration without N+1

The query returns only ids. `pageFromCandidates` loads the posts by id (re-checking `visibleTo`), then `hydrate()` adds viewer-specific fields with three queries in parallel, whatever the page size:

```ts
// apps/api/src/modules/posts/posts.service.ts
const [myLikes, likers, follows] = await Promise.all([
  ids.length
    ? prisma.postLike.findMany({
        where: { userId: viewer.id, postId: { in: ids } },
        select: { postId: true },
      })
    : [],
  recentPostLikers(ids),
  ...
```

Result per post: `likedByMe`, `recentLikers` (the 3 latest, for "You, Ana and 3 others"), `followingAuthor`, `canEdit` (author only), `canDelete` (author or admin). The UI shows menus from these flags, but the server checks again on every write.

## Counts without COUNT(*)

`likeCount` and `commentCount` are columns on `posts`, updated in the same transaction as the like/comment (sections 8 and 9). Rendering a feed page never counts rows.

## Search reuses the same pipeline

Full-text post search (`/api/search/posts`) builds a prefix `tsquery` (`photo:*`), filters with the same visibility rule, and passes the ids through the same `pageFromCandidates`. It matches an expression GIN index on `to_tsvector('english', coalesce(content, ''))`; people search uses a `pg_trgm` GIN index on the lower-cased full name.
