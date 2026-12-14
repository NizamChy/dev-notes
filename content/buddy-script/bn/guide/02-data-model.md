---
title: "Data model: user, post, comment, like"
summary: "UUID key, Visibility enum, reply এর জন্য self-referencing comment, composite-key like আর denormalised counter।"
---

Schema আছে `apps/api/prisma/schema.prisma` এ। Table: `users`, `sessions`, `posts`, `comments`, `post_likes`, `comment_likes`, `follows`, `notifications`, `jobs`, `upload_staging`।

## Post আর visibility

```prisma
// apps/api/prisma/schema.prisma
enum Visibility {
  PUBLIC
  PRIVATE
}
```

Post এ optional `content` (max 5000) আর optional image (`imageUrl`, `imageWidth`, `imageHeight`, `imageStatus`, `imageBlur`)। `PRIVATE` মানে "only me"। Width/height রাখা হয় যাতে UI আগে থেকে জায়গা রাখতে পারে, layout লাফ না দেয়।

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

এই দুইটা index feed query এর দুইটা branch এর সাথে হুবহু মেলে (section 6)।

## Comment আর reply: একটা table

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

- Self-relation: `parentId = null` হলে top-level comment, না হলে reply।
- `onDelete: Cascade` মানে comment delete করলে database নিজেই তার reply মুছে দেয়।
- Index `(postId, parentId, createdAt, id)` আর `(parentId, createdAt, id)` "post এর comment" আর "comment এর reply" query serve করে।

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

আলাদা id নেই। একই user এর দ্বিতীয় like database নিজেই refuse করে। `CommentLike` একই, `(commentId, userId)` দিয়ে। `Follow` ও একইভাবে `(followerId, followeeId)`।

## অন্যান্য choice

- সব জায়গায় UUID key (`@default(uuid()) @db.Uuid`), `timestamptz(3)` time, length-capped `VarChar` column।
- Email lower-case এ রাখা হয় (zod `.toLowerCase()` করে), তাই `@unique` case-insensitive এর মতো কাজ করে।
- User এ `Role` enum `USER` / `ADMIN`, RBAC এর জন্য।
- `Session` এ refresh token এর শুধু SHA-256 `tokenHash`, আর rotation এর জন্য `familyId` (section 3)।
- সব child row এ `onDelete: Cascade`, তাই post delete করলে comment আর like app code ছাড়াই মুছে যায়।
