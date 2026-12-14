---
title: "Data model: users, posts, comments, likes"
summary: "UUID keys, a Visibility enum, self-referencing comments for replies, composite-key likes and denormalised counters."
---

The schema lives in `apps/api/prisma/schema.prisma`. Tables: `users`, `sessions`, `posts`, `comments`, `post_likes`, `comment_likes`, `follows`, `notifications`, `jobs`, `upload_staging`.

## Posts and visibility

```prisma
// apps/api/prisma/schema.prisma
enum Visibility {
  PUBLIC
  PRIVATE
}
```

A post has optional `content` (max 5000) and an optional image (`imageUrl`, `imageWidth`, `imageHeight`, `imageStatus`, `imageBlur`). `PRIVATE` means "only me". The width/height are stored so the UI can reserve space and avoid layout shift.

```prisma
// apps/api/prisma/schema.prisma (model Post)
  /// Denormalised counters, maintained transactionally, so the feed never runs COUNT(*).
  likeCount    Int          @default(0) @map("like_count")
  commentCount Int          @default(0) @map("comment_count")
  ...
  /// Feed: public posts, newest first (keyset pagination on created_at, id).
  @@index([visibility, createdAt(sort: Desc), id(sort: Desc)])
  /// Feed: the viewer's own private posts, newest first (and per-author listings).
  @@index([authorId, visibility, createdAt(sort: Desc), id(sort: Desc)])
```

The two indexes match exactly the two branches of the feed query (section 6).

## Comments and replies: one table

```prisma
// apps/api/prisma/schema.prisma
/// Top-level comments have parentId = null; replies point at their top-level comment.
model Comment {
  ...
  parentId   String?   @map("parent_id") @db.Uuid
  likeCount  Int       @default(0) @map("like_count")
  replyCount Int       @default(0) @map("reply_count")
  ...
  parent        Comment?       @relation("CommentReplies", fields: [parentId], references: [id], onDelete: Cascade)
  replies       Comment[]      @relation("CommentReplies")
```

- A self-relation: `parentId = null` is a top-level comment, otherwise it's a reply.
- `onDelete: Cascade` means deleting a comment removes its replies in the database.
- Indexes `(postId, parentId, createdAt, id)` and `(parentId, createdAt, id)` serve "comments of a post" and "replies of a comment".

## Likes: composite primary key

```prisma
// apps/api/prisma/schema.prisma
/// Composite PK makes "like" idempotent and enforces one like per user per post.
model PostLike {
  postId    String   @map("post_id") @db.Uuid
  userId    String   @map("user_id") @db.Uuid
  ...
  @@id([postId, userId])
  /// "Who liked this" list, newest first.
  @@index([postId, createdAt(sort: Desc)])
```

No surrogate id. The database itself refuses a second like by the same user. `CommentLike` is the same with `(commentId, userId)`. `Follow` uses `(followerId, followeeId)` the same way.

## Other choices

- UUID keys everywhere (`@default(uuid()) @db.Uuid`), `timestamptz(3)` times, length-capped `VarChar` columns.
- Email is stored lower-cased (zod does `.toLowerCase()`), so the `@unique` is effectively case-insensitive.
- `Role` enum `USER` / `ADMIN` on the user, used for RBAC.
- `Session` stores only a SHA-256 `tokenHash` of the refresh token, plus a `familyId` for rotation (section 3).
- All child rows use `onDelete: Cascade`, so deleting a post removes its comments and likes without app code.
