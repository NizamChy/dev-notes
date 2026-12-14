---
title: "Interview এর talking points"
summary: "Project এর ছয়টা অংশ বোঝানোর point, মুখস্থ script না।"
---

> মুখস্থ বলো না। Point গুলো বোঝো, নিজের ভাষায় বলো, পারলে code খুলে দেখাও।

## Q1. এক মিনিটে project

- দেওয়া HTML design থেকে social feed: auth, public/"only me" post, like, এক level reply সহ comment, follow, search, notification
- Monorepo: Next.js 16 web, Express 5 API, Prisma + PostgreSQL, optional Redis, Playwright e2e; সব TypeScript
- Browser শুধু Next.js এর সাথে কথা বলে; `/api/*` Express এ rewrite হয়, তাই cookie first-party
- দুইটা Vercel project, Neon Postgres, image এর জন্য Vercel Blob; GitHub Actions এ CI

## Q2. Auth কীভাবে কাজ করে

- 15 মিনিটের HS256 access JWT + 30 দিনের opaque refresh token, দুইটাই `httpOnly`, `SameSite=Lax` cookie
- Refresh token এর শুধু SHA-256 hash রাখা; প্রতিটা refresh এ rotate হয়
- Revoke হওয়া token আবার এলে (10 s grace এর পরে) পুরো family revoke = চুরি ধরা
- Web client চুপচাপ refresh এর পরে একবার retry করে; একসাথে অনেক 401 একটা refresh promise share করে
- CSRF: SameSite + origin allow-list; brute force: IP + email ধরে rate limit, শুধু fail গোনা

## Q3. Feed query

- নিয়ম: সব public post + আমার private post, নতুন আগে
- `OR` একটা sorted index ব্যবহার করতে পারে না → নিজের index সহ দুইটা branch, `UNION ALL`, `LIMIT`
- Keyset cursor `(created_at, id)`, opaque base64url, zod দিয়ে validate; OFFSET নেই
- নির্দিষ্ট সংখ্যক query তে hydration: `likedByMe`, `LATERAL` দিয়ে 3 জন recent liker, follow state

## Q4. Like আর counter

- Toggle এর বদলে `PUT` / `DELETE` → idempotent
- Composite PK `(post_id, user_id)` + `createMany skipDuplicates`; row বদলালেই শুধু counter নড়ে, same transaction এ
- TanStack Query দিয়ে optimistic UI: `onMutate` patch, `onError` rollback, `onSuccess` server এর number

## Q5. Comment আর reply

- একটা `comments` table, self-relation `parentId`; reply এর reply root এ জোড়ে → max গভীরতা 2
- `commentCount` আর `replyCount` same transaction এ; delete এ `1 + replyCount` বিয়োগ
- Author edit করে; author, post owner বা admin delete করে; private post এর comment `404`

## Q6. Scale এর যে idea আসলেই বানিয়েছি

- Following timeline: Redis sorted set এ fan-out on write, celebrity on read, Redis বন্ধ হলে SQL fallback
- Postgres table এ background job: same transaction এ outbox, `FOR UPDATE SKIP LOCKED`, exponential backoff, Vercel এ `waitUntil` + daily cron
- Image: request এ header check, ভারী `sharp` re-encode job এ, blur placeholder, ready না হওয়া পর্যন্ত polling

## "কী improve করবে?" জিজ্ঞেস করলে

- README এর roadmap: 30 second polling এর বদলে SSE দিয়ে real-time update, profile page, ranked "For you" feed, moderation আর block/mute, email verification আর password reset, observability (OpenTelemetry, Sentry), job বেশি হলে আলাদা queue (যেমন BullMQ)
