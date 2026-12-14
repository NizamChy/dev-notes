---
title: "Feed query: OR er bodole UNION ALL"
summary: "Public post ar amar private post, duita index-ordered branch merge, tarpor fixed shonkhok query te hydrate."
---

Niyom: shobai shob **public** post dekhe, ar nijer **private** post, notun age.

Shoja query hoto `WHERE visibility = 'PUBLIC' OR author_id = me ORDER BY created_at DESC`. Shomossha: oi `OR` er jonno ekta-o index sorted na, tai Postgres 10 ta row neyar age onek boro set sort korte pare.

## Duita branch, protita nijer index e hate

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

- Branch 1 `(visibility, created_at DESC, id DESC)` index use kore.
- Branch 2 `(author_id, visibility, created_at DESC, id DESC)`.
- Protita index range scan, `take` row er pore theme jay. Shorbochcho `2 × take` row merge kora shosta. Hajar post hok ba dosh koti, ekta page er khoroch ekoi.
- `UNION ALL` (`UNION` na): branch duita overlap korte pare na (PUBLIC bonam PRIVATE), tai dedupe lage na.
- `take = limit + 1`: ekta extra row bole porer page ache kina.

Raw SQL, tobuo nirapod: tagged template shoho `$queryRaw` `${...}` ke bound parameter banay, string jora na.

## N+1 chara hydration

Query shudhu id ferot dey. `pageFromCandidates` id diye post load kore (abar `visibleTo` check kore), tarpor `hydrate()` page joto boroi hok, parallel e tinta query diye viewer-specific field jog kore:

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

Protita post e: `likedByMe`, `recentLikers` (shesh 3 jon, "You, Ana and 3 others" er jonno), `followingAuthor`, `canEdit` (shudhu author), `canDelete` (author ba admin). UI ei flag dekhe menu dekhay, kintu protita write e server abar check kore.

## COUNT(*) chara count

`likeCount` ar `commentCount` `posts` er column, like/comment er same transaction e update hoy (section 8 ar 9). Feed page render korte kokhono row gona hoy na.

## Search o same pipeline

Full-text post search (`/api/search/posts`) prefix `tsquery` banay (`photo:*`), same visibility rule diye filter kore, ar id gulo same `pageFromCandidates` e pathay. Eta `to_tsvector('english', coalesce(content, ''))` er upor ekta expression GIN index er sathe mile; people search lower-case full name er upor `pg_trgm` GIN index use kore.
