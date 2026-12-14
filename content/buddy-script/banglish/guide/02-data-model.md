---
title: "Data model: user, post, comment, like"
summary: "UUID key, Visibility enum, reply er jonno self-referencing comment, composite-key like ar denormalised counter."
---

Schema ache `apps/api/prisma/schema.prisma` e. Table: `users`, `sessions`, `posts`, `comments`, `post_likes`, `comment_likes`, `follows`, `notifications`, `jobs`, `upload_staging`.

## Post ar visibility

```prisma
// apps/api/prisma/schema.prisma
enum Visibility {
  PUBLIC
  PRIVATE
}
```

Post e optional `content` (max 5000) ar optional image (`imageUrl`, `imageWidth`, `imageHeight`, `imageStatus`, `imageBlur`). `PRIVATE` mane "only me". Width/height rakha hoy jate UI age theke jayga rakhte pare, layout laph na dey.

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

Ei duita index feed query er duita branch er sathe hubohu mile (section 6).

## Comment ar reply: ekta table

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

- Self-relation: `parentId = null` hole top-level comment, na hole reply.
- `onDelete: Cascade` mane comment delete korle database nijei tar reply muche dey.
- Index `(postId, parentId, createdAt, id)` ar `(parentId, createdAt, id)` "post er comment" ar "comment er reply" query serve kore.

## Like: composite primary key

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

Alada id nai. Ekoi user er ditiyo like database nijei refuse kore. `CommentLike` same, `(commentId, userId)` diye. `Follow` o same bhabe `(followerId, followeeId)`.

## Onnanno choice

- Shob jaygay UUID key (`@default(uuid()) @db.Uuid`), `timestamptz(3)` time, length-capped `VarChar` column.
- Email lower-case e rakha hoy (zod `.toLowerCase()` kore), tai `@unique` case-insensitive er moto kaj kore.
- User e `Role` enum `USER` / `ADMIN`, RBAC er jonno.
- `Session` e refresh token er shudhu SHA-256 `tokenHash`, ar rotation er jonno `familyId` (section 3).
- Shob child row e `onDelete: Cascade`, tai post delete korle comment ar like app code chara muche jay.
