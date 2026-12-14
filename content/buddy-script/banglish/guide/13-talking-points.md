---
title: "Interview er talking points"
summary: "Project er chhoyta ongsho bojhanor point, mukhosto script na."
---

> Mukhosto bolo na. Point gulo bojho, nijer bhashay bolo, parle code khule dekhao.

## Q1. Ek minute e project

- Deya HTML design theke social feed: auth, public/"only me" post, like, ek level reply shoho comment, follow, search, notification
- Monorepo: Next.js 16 web, Express 5 API, Prisma + PostgreSQL, optional Redis, Playwright e2e; shob TypeScript
- Browser shudhu Next.js er sathe kotha bole; `/api/*` Express e rewrite hoy, tai cookie first-party
- Duita Vercel project, Neon Postgres, image er jonno Vercel Blob; GitHub Actions e CI

## Q2. Auth kivabe kaj kore

- 15 minute er HS256 access JWT + 30 din er opaque refresh token, duitai `httpOnly`, `SameSite=Lax` cookie
- Refresh token er shudhu SHA-256 hash rakha; protita refresh e rotate hoy
- Revoke howa token abar ashle (10 s grace er pore) puro family revoke = churi dhora
- Web client chupchap refresh er pore ekbar retry kore; ekshathe onek 401 ekta refresh promise share kore
- CSRF: SameSite + origin allow-list; brute force: IP + email dhore rate limit, shudhu fail gona

## Q3. Feed query

- Niyom: shob public post + amar private post, notun age
- `OR` ekta sorted index use korte pare na → nijer index shoho duita branch, `UNION ALL`, `LIMIT`
- Keyset cursor `(created_at, id)`, opaque base64url, zod diye validate; OFFSET nai
- Fixed shonkhok query te hydration: `likedByMe`, `LATERAL` diye 3 jon recent liker, follow state

## Q4. Like ar counter

- Toggle er bodole `PUT` / `DELETE` → idempotent
- Composite PK `(post_id, user_id)` + `createMany skipDuplicates`; row bodlalei shudhu counter nore, same transaction e
- TanStack Query diye optimistic UI: `onMutate` patch, `onError` rollback, `onSuccess` server er number

## Q5. Comment ar reply

- Ekta `comments` table, self-relation `parentId`; reply er reply root e jure → max gobhirota 2
- `commentCount` ar `replyCount` same transaction e; delete e `1 + replyCount` biyog
- Author edit kore; author, post owner ba admin delete kore; private post er comment `404`

## Q6. Scale er je idea ashole banaisi

- Following timeline: Redis sorted set e fan-out on write, celebrity on read, Redis bondho hole SQL fallback
- Postgres table e background job: same transaction e outbox, `FOR UPDATE SKIP LOCKED`, exponential backoff, Vercel e `waitUntil` + daily cron
- Image: request e header check, bhari `sharp` re-encode job e, blur placeholder, ready na howa porjonto polling

## "Ki improve korbe?" jiggesh korle

- README er roadmap: 30 second polling er bodole SSE diye real-time update, profile page, ranked "For you" feed, moderation ar block/mute, email verification ar password reset, observability (OpenTelemetry, Sentry), job beshi hole alada queue (jemon BullMQ)
