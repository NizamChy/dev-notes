---
title: "Likes: idempotent, counted in a transaction, optimistic UI"
summary: "PUT/DELETE, createMany with skipDuplicates, counters only move when a row changed, recent likers via LATERAL."
---

## The API shape

```text
PUT    /api/posts/:id/like     like   (idempotent)
DELETE /api/posts/:id/like     unlike (idempotent)
GET    /api/posts/:id/likes    who liked, paginated
```

Not a "toggle" endpoint. `PUT` and `DELETE` describe the final state, so a double click or a network retry can't flip it twice. Comments and replies have the same three routes under `/api/comments/:id/...`.

## The service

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

Step by step:

- `createMany` + `skipDuplicates` → `INSERT ... ON CONFLICT DO NOTHING` on the `(post_id, user_id)` primary key. `count` is 1 if a row was really inserted, 0 if it already existed.
- The counter is incremented **only if `count` is 1**, inside the same transaction. So the counter and the rows can't drift.
- `{ increment: 1 }` is an atomic `SET like_count = like_count + 1`, safe under concurrency (no read-modify-write in JS).
- The notification is written in the same transaction too. `unlikePost` mirrors this and calls `retract()`, which deletes the notification if it's still unread.

## "You, Ana and 3 others"

The feed needs the 3 most recent likers of each post. One query for the whole page:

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

`LATERAL` runs the inner query once per post id, and `LIMIT n` stops after n rows on the `(post_id, created_at DESC)` index. A post with a million likes costs the same as one with three.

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

- `onMutate`: cancel in-flight post fetches (so they don't overwrite the optimistic state), then flip the heart and count immediately.
- `onError`: put the old post back and show a toast.
- `onSuccess`: write the server's real `liked` and `likeCount`, and invalidate the "who liked" dialog.
