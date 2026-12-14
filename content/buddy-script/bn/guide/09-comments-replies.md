---
title: "Comment আর এক level reply"
summary: "Reply এর reply একই thread এ যায়, counter এক transaction এ নড়ে, owner moderate করতে পারে, post প্রতি lazy load।"
---

## বানানো: এক level এ flatten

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

- `parentId` সহ `POST /api/posts/:id/comments` reply বানায়। ছাড়া হলে top-level comment।
- Reply এর reply দিলে `parent.parentId` set থাকে, তাই নতুন row **top-level** comment কে point করে। Tree কখনো 2 এর বেশি গভীর হয় না, query আর UI সোজা থাকে।
- Parent কে একই post এর হতে হবে, তাই অন্য post এর comment এ reply জোড়া যায় না।

তারপর একটা transaction: comment insert, post এ `commentCount + 1`, reply হলে root এ `replyCount + 1`, আর notification লেখা।

```ts
// apps/api/src/modules/comments/comments.service.ts
// The person replied to hears about the reply; the post author hears about any comment.
const recipients = new Map<string, "REPLY" | "COMMENT">();
if (parentAuthorId) recipients.set(parentAuthorId, "REPLY");
if (!recipients.has(created.post.authorId)) recipients.set(created.post.authorId, "COMMENT");
```

Recipient ধরে `Map`, তাই একই মানুষ দুইটা notification পায় না। `notify()` নিজের কাজ বাদ দেয়।

## পড়া: lazy আর আলাদা order এ

- `GET /api/posts/:id/comments`: শুধু top-level (`parentId: null`), **নতুন আগে**, web এ 5টা করে।
- `GET /api/comments/:id/replies`: **পুরনো আগে** (কথোপকথনের order), তাই cursor `lt` এর বদলে `gt` ব্যবহার করে।
- Comment load হয় শুধু user খুললে (`useComments(postId, enabled)`), feed এর সাথে না।

## কে delete করতে পারে

```ts
// apps/api/src/modules/comments/comments.service.ts (hydrate)
// Comment author, the post's author (moderating their own post) or an admin.
canDelete: c.authorId === viewer.id || post.authorId === viewer.id || viewer.role === "ADMIN",
```

Edit শুধু author, আর `editedAt` set করে ("edited" দেখায়)। এর জন্য `updatedAt` ব্যবহার হয় না, কারণ counter বদলালেও এটা নড়ে।

## Delete এ counter ঠিক থাকে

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

Comment টা transaction এর **ভেতরে** আবার পড়া হয়, যাতে যে `replyCount` বিয়োগ হয় তা current। Top-level comment delete করলে `ON DELETE CASCADE` তার reply মুছে দেয়, তাই post এর count `1 + replyCount` কমে। Reply delete করলে root এর `replyCount` ও কমে।

প্রতিটা comment route আগে post visible কিনা দেখে (`getVisibleCommentOrThrow` post এর visibility দিয়ে filter করে), তাই অন্যের private post এর comment `404`।
