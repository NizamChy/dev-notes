---
title: "Interview talking points"
summary: "Chhoy ta concept explain korar jonno point, script na."
---

> Mukhosto kore bolo na. Point gulo bujhe nijer bhashay bolo, ar pare hole code khule dekhao.

## Q1. Project ta ek minute e

- Event ticket, party-supply shop, custom event planning; teen role (USER, ORGANIZER, ADMIN)
- Next.js 16 frontend + Express 5 API, Prisma 7, Postgres (Neon), Vercel e duita project
- Browser shudhu Next.js er shathe kotha bole; `/api/*` rewrite → cookie first-party
- Highlight: refresh token rotation, oversell hoy na emon payment, route guard, Banglish bujha chatbot, 34 ta API test

## Q2. Auth kivabe kaj kore

- Access JWT 15 min + opaque refresh token 7 din, duitai httpOnly, SameSite=Lax cookie
- Refresh token DB te HMAC hash; protita use e rotate; batil token abar ashle user er shob session bondho
- Protita request e DB theke role + isActive → role change shathe shathe; stale hole notun access cookie
- Frontend: proxy.ts (jose) page render er age guard; client e 401 → ekbar refresh (single flight) → retry

## Q3. Duijon eki shesh seat kinle

- Booking e seat dhora hoy na, payment e hoy (unpaid booking seat atkay na)
- `updateMany where seatsSold <= total - qty, increment` → check + update ekta statement, row lock
- `count === 0` → 409, `$transaction` rollback
- Booking status o conditional (`PENDING | FAILED` → PAID) → double pay hoy na
- EventHive e `FOR UPDATE` chilo; tulona: 3 query bonam 1, lock lomba bonam chhoto

## Q4. Prisma keno, raw SQL er bodole

- Schema theke type, migration generate, default e parameterized
- Dynamic filter object diye, `$n` index hishab nai
- Kom: `FOR UPDATE` nai, complex query te `$queryRaw`; tobe conditional update e kaj hoye geche
- Error code: P2002 → 409, P2025 → 404, P2003 → 409

## Q5. Next.js e kon page kothay render

- Public (events) Server Component + `serverGet` no-store → SEO, fresh seat count
- Dashboard client + TanStack Query (staleTime 30s, 4xx e retry na, shared queryOptions)
- Cart Zustand + localStorage; `useSyncExternalStore` diye hydration mismatch edano
- Filter URL e → share, back button, server render

## Q6. Serverless e image upload

- Vercel er disk ephemeral → multer memory → sharp (rotate, 1600px, WebP 75) → Postgres `Bytes`
- sharp decode kore → mithya mimetype dhora pore, EXIF bad
- Unique URL → `Cache-Control: immutable`, 1 bochor
- Boro scale e S3/Cloudinary bhalo; ekhane extra service chara chole
