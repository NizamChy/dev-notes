---
title: "Interview talking points"
summary: "Points for explaining six concepts, not a script."
---

> Don't memorize and recite. Understand the points, say them in your own words, and open the code to show it if you can.

## Q1. The project in one minute

- Event tickets, a party-supply shop, custom event planning; three roles (USER, ORGANIZER, ADMIN)
- Next.js 16 frontend + Express 5 API, Prisma 7, Postgres (Neon), two projects on Vercel
- The browser only talks to Next.js; `/api/*` rewrite → first-party cookie
- Highlights: refresh token rotation, payment that can't oversell, route guard, a chatbot that understands Banglish, 34 API tests

## Q2. How auth works

- Access JWT 15 min + opaque refresh token 7 days, both in httpOnly, SameSite=Lax cookies
- Refresh token stored in the DB as an HMAC hash; rotated on every use; if a revoked token comes back, all of the user's sessions are closed
- Role + isActive read from the DB on every request → role changes apply right away; if stale, a new access cookie
- Frontend: proxy.ts (jose) guards before the page renders; on the client a 401 → one refresh (single flight) → retry

## Q3. Two people buy the same last seat

- Seats aren't held at booking, they're taken at payment (an unpaid booking doesn't block a seat)
- `updateMany where seatsSold <= total - qty, increment` → check + update in one statement, row lock
- `count === 0` → 409, `$transaction` rollback
- Booking status is conditional too (`PENDING | FAILED` → PAID) → no double pay
- EventHive had `FOR UPDATE`; comparison: 3 queries vs 1, long lock vs short

## Q4. Why Prisma instead of raw SQL

- Types from the schema, generated migrations, parameterized by default
- Dynamic filters as objects, no `$n` index bookkeeping
- Downsides: no `FOR UPDATE`, complex queries need `$queryRaw`; but a conditional update did the job
- Error codes: P2002 → 409, P2025 → 404, P2003 → 409

## Q5. Where each page renders in Next.js

- Public (events): Server Component + `serverGet` no-store → SEO, fresh seat counts
- Dashboard: client + TanStack Query (staleTime 30s, no retry on 4xx, shared queryOptions)
- Cart: Zustand + localStorage; hydration mismatch avoided with `useSyncExternalStore`
- Filters in the URL → sharing, back button, server render

## Q6. Image upload on serverless

- Vercel's disk is ephemeral → multer memory → sharp (rotate, 1600px, WebP 75) → Postgres `Bytes`
- sharp decodes the image → a fake mimetype gets caught, EXIF is dropped
- Unique URL → `Cache-Control: immutable`, 1 year
- At large scale S3/Cloudinary is better; here it works without an extra service
