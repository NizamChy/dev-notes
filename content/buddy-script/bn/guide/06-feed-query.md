---
title: "Feed query: OR এর বদলে UNION ALL"
summary: "Public post আর আমার private post, দুইটা index-ordered branch merge, তারপর নির্দিষ্ট সংখ্যক query তে hydrate।"
---

নিয়ম: সবাই সব **public** post দেখে, আর নিজের **private** post, নতুন আগে।

সোজা query হতো `WHERE visibility = 'PUBLIC' OR author_id = me ORDER BY created_at DESC`। সমস্যা: ওই `OR` এর জন্য একটাও index sorted না, তাই Postgres 10টা row নেওয়ার আগে অনেক বড় set sort করতে পারে।

## দুইটা branch, প্রতিটা নিজের index এ হাঁটে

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

- Branch 1 `(visibility, created_at DESC, id DESC)` index ব্যবহার করে।
- Branch 2 `(author_id, visibility, created_at DESC, id DESC)`।
- প্রতিটা index range scan, `take` row এর পরে থেমে যায়। সর্বোচ্চ `2 × take` row merge করা সস্তা। হাজার post হোক বা দশ কোটি, একটা page এর খরচ একই।
- `UNION ALL` (`UNION` না): branch দুইটা overlap করতে পারে না (PUBLIC বনাম PRIVATE), তাই dedupe লাগে না।
- `take = limit + 1`: একটা extra row বলে পরের page আছে কিনা।

Raw SQL, তবুও নিরাপদ: tagged template সহ `$queryRaw` `${...}` কে bound parameter বানায়, string জোড়া না।

## N+1 ছাড়া hydration

Query শুধু id ফেরত দেয়। `pageFromCandidates` id দিয়ে post load করে (আবার `visibleTo` check করে), তারপর `hydrate()` page যত বড়ই হোক, parallel এ তিনটা query দিয়ে viewer-specific field যোগ করে:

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

প্রতিটা post এ: `likedByMe`, `recentLikers` (শেষ 3 জন, "You, Ana and 3 others" এর জন্য), `followingAuthor`, `canEdit` (শুধু author), `canDelete` (author বা admin)। UI এই flag দেখে menu দেখায়, কিন্তু প্রতিটা write এ server আবার check করে।

## COUNT(*) ছাড়া count

`likeCount` আর `commentCount` `posts` এর column, like/comment এর same transaction এ update হয় (section 8 আর 9)। Feed page render করতে কখনো row গোনা হয় না।

## Search ও একই pipeline

Full-text post search (`/api/search/posts`) prefix `tsquery` বানায় (`photo:*`), একই visibility rule দিয়ে filter করে, আর id গুলো একই `pageFromCandidates` এ পাঠায়। এটা `to_tsvector('english', coalesce(content, ''))` এর উপর একটা expression GIN index এর সাথে মেলে; people search lower-case full name এর উপর `pg_trgm` GIN index ব্যবহার করে।
