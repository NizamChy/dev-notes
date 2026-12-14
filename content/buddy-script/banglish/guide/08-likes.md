---
title: "Like: idempotent, transaction e gona, optimistic UI"
summary: "PUT/DELETE, skipDuplicates shoho createMany, row bodlalei shudhu counter nore, LATERAL diye recent liker."
---

## API er shape

```text
PUT    /api/posts/:id/like     like   (idempotent)
DELETE /api/posts/:id/like     unlike (idempotent)
GET    /api/posts/:id/likes    who liked, paginated
```

"Toggle" endpoint na. `PUT` ar `DELETE` shesh obostha bole dey, tai double click ba network retry duibar ulte dite pare na. Comment ar reply er jonno `/api/comments/:id/...` er niche same tinta route.

## Service

```ts
// apps/api/src/modules/likes/likes.service.ts
export async function likePost(postId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.postLike.createMany({
      data: [{ postId, userId }],
      skipDuplicates: true,
    });
    const post = count
      ? await tx.post.update({
          where: { id: postId },
          data: { likeCount: { increment: 1 } },
          select: { likeCount: true, authorId: true },
        })
      : await tx.post.findUniqueOrThrow({ where: { id: postId }, select: { likeCount: true, authorId: true } });
    if (count) await notify(tx, { recipientId: post.authorId, actorId: userId, type: "POST_LIKE", postId });
    return { liked: true, likeCount: post.likeCount };
  });
}
```

Dhape dhape:

- `createMany` + `skipDuplicates` → `(post_id, user_id)` primary key er upor `INSERT ... ON CONFLICT DO NOTHING`. Row sotti insert hole `count` 1, agei thakle 0.
- Counter **shudhu `count` 1 hole** bare, same transaction er bhitore. Tai counter ar row kokhono alada hoy na.
- `{ increment: 1 }` atomic `SET like_count = like_count + 1`, concurrency te nirapod (JS e read-modify-write nai).
- Notification o same transaction e lekha hoy. `unlikePost` ulta kaj kore ar `retract()` call kore, notification unread thakle muche dey.

## "You, Ana and 3 others"

Feed e protita post er shesh 3 jon liker lage. Puro page er jonno ekta query:

```sql
-- apps/api/src/modules/likes/likes.service.ts (recentPostLikers)
FROM unnest(ARRAY[...post ids...]) AS p(id)
CROSS JOIN LATERAL (
  SELECT pl.user_id, pl.created_at
  FROM post_likes pl
  WHERE pl.post_id = p.id
  ORDER BY pl.created_at DESC
  LIMIT ${n}
) l
JOIN users u ON u.id = l.user_id
```

`LATERAL` protita post id er jonno bhitorer query ekbar chalay, ar `LIMIT n` `(post_id, created_at DESC)` index e n row er pore theme jay. Dosh lakh like er post er khoroch tin like er post er shoman.

## Optimistic UI

```ts
// apps/web/src/hooks/use-feed.ts (useTogglePostLike)
onMutate: async ({ post, like }) => {
  await qc.cancelQueries({ queryKey: postsKey });
  const before = post;
  patchPost(qc, post.id, (p) => ({
    ...p,
    likedByMe: like,
    likeCount: Math.max(0, p.likeCount + (like ? 1 : -1)),
    ...
  }));
  return { before };
},
onError: (err, { post }, ctx) => {
  if (ctx) patchPost(qc, post.id, () => ctx.before);
  toast.error(errorMessage(err));
},
```

- `onMutate`: cholte thaka post fetch cancel (jate optimistic state overwrite na kore), tarpor sathe sathe heart ar count ulte dao.
- `onError`: purono post ferot boshao ar toast dekhao.
- `onSuccess`: server er ashol `liked` ar `likeCount` likho, ar "who liked" dialog invalidate koro.
