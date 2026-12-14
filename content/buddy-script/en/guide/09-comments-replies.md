---
title: "Comments and one level of replies"
summary: "A reply to a reply joins the same thread, counters move in one transaction, owners can moderate, lazy loading per post."
---

## Creating: flatten to one level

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

- `POST /api/posts/:id/comments` with `parentId` creates a reply. Without it, a top-level comment.
- If you reply to a reply, `parent.parentId` is set, so the new row points at the **top-level** comment. The tree never gets deeper than 2, which keeps queries and UI simple.
- The parent must belong to the same post, so you can't attach a reply to a comment on another post.

Then one transaction: insert the comment, `commentCount + 1` on the post, `replyCount + 1` on the root if it's a reply, and write notifications.

```ts
// apps/api/src/modules/comments/comments.service.ts
// The person replied to hears about the reply; the post author hears about any comment.
const recipients = new Map<string, "REPLY" | "COMMENT">();
if (parentAuthorId) recipients.set(parentAuthorId, "REPLY");
if (!recipients.has(created.post.authorId)) recipients.set(created.post.authorId, "COMMENT");
```

A `Map` keyed by recipient, so the same person doesn't get two notifications. `notify()` drops self-actions.

## Reading: lazy and in different orders

- `GET /api/posts/:id/comments`: top-level only (`parentId: null`), **newest first**, 5 at a time on the web.
- `GET /api/comments/:id/replies`: **oldest first** (conversation order), so its cursor uses `gt` instead of `lt`.
- Comments load only when the user opens them (`useComments(postId, enabled)`), not with the feed.

## Who may delete

```ts
// apps/api/src/modules/comments/comments.service.ts (hydrate)
// Comment author, the post's author (moderating their own post) or an admin.
canDelete: c.authorId === viewer.id || post.authorId === viewer.id || viewer.role === "ADMIN",
```

Editing is author only, and sets `editedAt` (shown as "edited"). `updatedAt` isn't used for that, because it also moves when counters change.

## Deleting keeps counters right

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

The comment is re-read **inside** the transaction so the `replyCount` subtracted is current. Deleting a top-level comment removes its replies by `ON DELETE CASCADE`, so the post count drops by `1 + replyCount`. Deleting a reply also decrements the root's `replyCount`.

Every comment route checks the post is visible first (`getVisibleCommentOrThrow` filters on the post's visibility), so comments on someone else's private post return `404`.
