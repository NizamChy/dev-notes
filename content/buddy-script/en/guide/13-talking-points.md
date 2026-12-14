---
title: "Interview talking points"
summary: "Points for explaining six parts of the project, not a script."
---

> Don't recite. Understand the points, say them in your own words, and open the code to show if you can.

## Q1. The project in one minute

- A social feed from supplied HTML designs: auth, public/"only me" posts, likes, comments with one level of replies, follow, search, notifications
- Monorepo: Next.js 16 web, Express 5 API, Prisma + PostgreSQL, optional Redis, Playwright e2e; all TypeScript
- The browser only talks to Next.js; `/api/*` is rewritten to Express, so cookies are first-party
- Deployed as two Vercel projects, Neon Postgres, Vercel Blob for images; CI on GitHub Actions

## Q2. How auth works

- 15-minute HS256 access JWT + opaque 30-day refresh token, both `httpOnly`, `SameSite=Lax` cookies
- Only the SHA-256 hash of the refresh token is stored; it rotates on every refresh
- A revoked token used again (after a 10 s grace) revokes the whole family = theft detection
- The web client retries once after a silent refresh; concurrent 401s share one refresh promise
- CSRF: SameSite + origin allow-list; brute force: rate limit per IP + email, failures only

## Q3. The feed query

- Rule: all public posts + my private posts, newest first
- `OR` can't use one ordered index → two branches with their own index, `UNION ALL`, `LIMIT`
- Keyset cursor `(created_at, id)`, opaque base64url, validated by zod; no OFFSET
- Hydration in a fixed number of queries: `likedByMe`, 3 recent likers via `LATERAL`, follow state

## Q4. Likes and counters

- `PUT` / `DELETE` instead of toggle → idempotent
- Composite PK `(post_id, user_id)` + `createMany skipDuplicates`; counter moves only if a row changed, in the same transaction
- Optimistic UI with TanStack Query: `onMutate` patch, `onError` rollback, `onSuccess` take server numbers

## Q5. Comments and replies

- One `comments` table, self-relation `parentId`; a reply to a reply is attached to the root → max depth 2
- `commentCount` and `replyCount` updated in the same transaction; delete subtracts `1 + replyCount`
- Author edits; author, post owner or admin deletes; private post comments are `404`

## Q6. Scale ideas I actually built

- Following timeline: fan-out on write into Redis sorted sets, celebrities on read, SQL fallback when Redis is down
- Background jobs in a Postgres table: outbox in the same transaction, `FOR UPDATE SKIP LOCKED`, exponential backoff, `waitUntil` on Vercel + daily cron
- Images: header check in the request, heavy `sharp` re-encode in a job, blur placeholder, polling until ready

## If they ask "what would you improve?"

- The README roadmap: real-time updates over SSE instead of 30-second polling, profile pages, ranked "For you" feed, moderation and block/mute, email verification and password reset, observability (OpenTelemetry, Sentry), a dedicated queue (e.g. BullMQ) when job volume grows
