---
title: "Interview talking points"
summary: "ছয়টা concept explain করার জন্য point, script না।"
---

> মুখস্থ করে বলো না। Point গুলো বুঝে নিজের ভাষায় বলো, আর পারলে code খুলে দেখাও।

## Q1. Project টা এক minute এ

- Event ticket, party-supply shop, custom event planning; তিনটা role (USER, ORGANIZER, ADMIN)
- Next.js 16 frontend + Express 5 API, Prisma 7, Postgres (Neon), Vercel এ দুইটা project
- Browser শুধু Next.js এর সাথে কথা বলে; `/api/*` rewrite → cookie first-party
- Highlight: refresh token rotation, oversell হয় না এমন payment, route guard, Banglish বোঝা chatbot, 34 টা API test

## Q2. Auth কীভাবে কাজ করে

- Access JWT 15 min + opaque refresh token 7 দিন, দুইটাই httpOnly, SameSite=Lax cookie
- Refresh token DB তে HMAC hash; প্রতিটা use এ rotate; বাতিল token আবার আসলে user এর সব session বন্ধ
- প্রতিটা request এ DB থেকে role + isActive → role change সাথে সাথে; stale হলে নতুন access cookie
- Frontend: proxy.ts (jose) page render এর আগে guard; client এ 401 → একবার refresh (single flight) → retry

## Q3. দুইজন একই শেষ seat কিনলে

- Booking এ seat ধরা হয় না, payment এ হয় (unpaid booking seat আটকায় না)
- `updateMany where seatsSold <= total - qty, increment` → check + update একটা statement, row lock
- `count === 0` → 409, `$transaction` rollback
- Booking status ও conditional (`PENDING | FAILED` → PAID) → double pay হয় না
- EventHive এ `FOR UPDATE` ছিল; তুলনা: 3 query বনাম 1, lock লম্বা বনাম ছোট

## Q4. Prisma কেন, raw SQL এর বদলে

- Schema থেকে type, migration generate, default এ parameterized
- Dynamic filter object দিয়ে, `$n` index হিসাব নেই
- কম: `FOR UPDATE` নেই, complex query তে `$queryRaw`; তবে conditional update এ কাজ হয়ে গেছে
- Error code: P2002 → 409, P2025 → 404, P2003 → 409

## Q5. Next.js এ কোন page কোথায় render

- Public (events) Server Component + `serverGet` no-store → SEO, fresh seat count
- Dashboard client + TanStack Query (staleTime 30s, 4xx এ retry না, shared queryOptions)
- Cart Zustand + localStorage; `useSyncExternalStore` দিয়ে hydration mismatch এড়ানো
- Filter URL এ → share, back button, server render

## Q6. Serverless এ image upload

- Vercel এর disk ephemeral → multer memory → sharp (rotate, 1600px, WebP 75) → Postgres `Bytes`
- sharp decode করে → মিথ্যা mimetype ধরা পড়ে, EXIF বাদ
- Unique URL → `Cache-Control: immutable`, 1 বছর
- বড় scale এ S3/Cloudinary ভালো; এখানে extra service ছাড়া চলে
