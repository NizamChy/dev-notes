---
title: "Comment ar ek level reply"
summary: "Reply er reply same thread e jay, counter ek transaction e nore, owner moderate korte pare, post proti lazy load."
---

## Banano: ek level e flatten

```ts
// apps/api/src/modules/comments/comments.service.ts
if (input.parentId) {
  const parent = await prisma.comment.findUnique({
    where: { id: input.parentId },
    select: { id: true, postId: true, parentId: true, authorId: true },
  });
  if (!parent || parent.postId !== postId) throw badRequest("Parent comment not found on this post");
  // Replies are one level deep (like Facebook): a reply to a reply joins the same thread.
  rootId = parent.parentId ?? parent.id;
  parentAuthorId = parent.authorId;
}
```

- `parentId` shoho `POST /api/posts/:id/comments` reply banay. Chara hole top-level comment.
- Reply er reply dile `parent.parentId` set thake, tai notun row **top-level** comment ke point kore. Tree kokhono 2 er beshi gobhir hoy na, query ar UI shoja thake.
- Parent ke same post er hote hobe, tai onno post er comment e reply jora jay na.

Tarpor ekta transaction: comment insert, post e `commentCount + 1`, reply hole root e `replyCount + 1`, ar notification lekha.

```ts
// apps/api/src/modules/comments/comments.service.ts
// The person replied to hears about the reply; the post author hears about any comment.
const recipients = new Map<string, "REPLY" | "COMMENT">();
if (parentAuthorId) recipients.set(parentAuthorId, "REPLY");
if (!recipients.has(created.post.authorId)) recipients.set(created.post.authorId, "COMMENT");
```

Recipient dhore `Map`, tai ekoi manush duita notification pay na. `notify()` nijer kaj baad dey.

## Pora: lazy ar alada order e

- `GET /api/posts/:id/comments`: shudhu top-level (`parentId: null`), **notun age**, web e 5 ta kore.
- `GET /api/comments/:id/replies`: **purono age** (kothopokothon er order), tai cursor `lt` er bodole `gt` use kore.
- Comment load hoy shudhu user khulle (`useComments(postId, enabled)`), feed er sathe na.

## Ke delete korte pare

```ts
// apps/api/src/modules/comments/comments.service.ts (hydrate)
// Comment author, the post's author (moderating their own post) or an admin.
canDelete: c.authorId === viewer.id || post.authorId === viewer.id || viewer.role === "ADMIN",
```

Edit shudhu author, ar `editedAt` set kore ("edited" dekhay). Er jonno `updatedAt` use hoy na, karon counter bodlaleo eta nore.

## Delete e counter thik thake

```ts
// apps/api/src/modules/comments/comments.service.ts
// Deleting a top-level comment cascades to its replies.
const removed = 1 + (current.parentId ? 0 : current.replyCount);
await tx.comment.delete({ where: { id: commentId } });
await tx.post.update({
  where: { id: existing.postId },
  data: { commentCount: { decrement: removed } },
});
```

Comment ta transaction er **bhitore** abar pora hoy, jate je `replyCount` biyog hoy ta current. Top-level comment delete korle `ON DELETE CASCADE` tar reply muche dey, tai post er count `1 + replyCount` kome. Reply delete korle root er `replyCount` o kome.

Protita comment route age post visible kina dekhe (`getVisibleCommentOrThrow` post er visibility diye filter kore), tai onner private post er comment `404`.
