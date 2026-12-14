---
title: "Like: idempotent, transaction এ গোনা, optimistic UI"
summary: "PUT/DELETE, skipDuplicates সহ createMany, row বদলালেই শুধু counter নড়ে, LATERAL দিয়ে recent liker।"
---

## API এর shape

```text
PUT    /api/posts/:id/like     like   (idempotent)
DELETE /api/posts/:id/like     unlike (idempotent)
GET    /api/posts/:id/likes    who liked, paginated
```

"Toggle" endpoint না। `PUT` আর `DELETE` শেষ অবস্থা বলে দেয়, তাই double click বা network retry দুইবার উল্টে দিতে পারে না। Comment আর reply এর জন্য `/api/comments/:id/...` এর নিচে একই তিনটা route।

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

ধাপে ধাপে:

- `createMany` + `skipDuplicates` → `(post_id, user_id)` primary key এর উপর `INSERT ... ON CONFLICT DO NOTHING`। Row সত্যি insert হলে `count` 1, আগেই থাকলে 0।
- Counter **শুধু `count` 1 হলে** বাড়ে, same transaction এর ভেতরে। তাই counter আর row কখনো আলাদা হয় না।
- `{ increment: 1 }` atomic `SET like_count = like_count + 1`, concurrency তে নিরাপদ (JS এ read-modify-write নেই)।
- Notification ও same transaction এ লেখা হয়। `unlikePost` উল্টো কাজ করে আর `retract()` call করে, notification unread থাকলে মুছে দেয়।

## "You, Ana and 3 others"

Feed এ প্রতিটা post এর শেষ 3 জন liker লাগে। পুরো page এর জন্য একটা query:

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

`LATERAL` প্রতিটা post id এর জন্য ভেতরের query একবার চালায়, আর `LIMIT n` `(post_id, created_at DESC)` index এ n row এর পরে থেমে যায়। দশ লাখ like এর post এর খরচ তিন like এর post এর সমান।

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

- `onMutate`: চলতে থাকা post fetch cancel (যাতে optimistic state overwrite না করে), তারপর সাথে সাথে heart আর count উল্টে দাও।
- `onError`: পুরনো post ফেরত বসাও আর toast দেখাও।
- `onSuccess`: server এর আসল `liked` আর `likeCount` লেখো, আর "who liked" dialog invalidate করো।
