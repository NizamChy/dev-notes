---
title: "Project টা কী, আর একটা request কীভাবে যায়"
summary: "web, api আর e2e নিয়ে monorepo। Browser শুধু Next.js এর সাথে কথা বলে, Next.js /api/* কে Express এ rewrite করে।"
---

Buddy Script একটা ছোট social feed, দেওয়া Login / Register / Feed HTML design থেকে বানানো। সবকিছু TypeScript।

```text
apps/
  web/   Next.js 16 (App Router) · Tailwind 4 · shadcn/ui · TanStack Query · react-hook-form + zod
  api/   Express 5 · Prisma 6 · PostgreSQL · Redis (ioredis) · zod · sharp · Vercel Blob
  e2e/   Playwright end-to-end tests
design/  the original HTML/CSS/images
```

User যা করতে পারে: register, login ("remember me" আর demo account button সহ), text/image post লেখা (public বা "only me"), post, comment আর reply তে like, এক level reply সহ comment, follow, search, আর notification।

## Request এর পথ

```text
Browser ──► Next.js (same origin)  /api/*  ──rewrite──►  Express API  ──►  Prisma ──► PostgreSQL
                                                              └──► Redis (Following timeline cache, optional)
```

Browser কখনো API host কে সরাসরি call করে না। `next.config.ts` rewrite করে:

```ts
// apps/web/next.config.ts
async rewrites() {
  return [
    { source: "/api/:path*", destination: `${API_URL}/api/:path*` },
    { source: "/uploads/:path*", destination: `${API_URL}/uploads/:path*` },
  ];
},
```

কেন এটা জরুরি:

- Auth cookie **first-party** হয়ে যায় (page এর same origin), তাই `SameSite=Lax` কাজ করে, third-party cookie বা CORS এর ঝামেলা নেই।
- আসল API URL (`API_URL`, শুধু server এর env var) কখনো client এ যায় না।

## API এর গঠন

`create-app.ts` Express app বানায়: `helmet`, `cors`, `compression`, JSON body limit `100kb`, `cookie-parser`, একটা origin guard, একটা global rate limiter, তারপর প্রতিটা module এর জন্য একটা router।

```ts
// apps/api/src/create-app.ts
app.use("/api/auth", authRouter);
app.use("/api/posts", postsRouter);
app.use("/api/comments", commentsRouter);
app.use("/api/admin", adminRouter);
app.use("/api/users", usersRouter);
app.use("/api/search", searchRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/internal", jobsRouter);
```

`src/modules/<name>/` এর প্রতিটা module এ `*.routes.ts` (HTTP, zod parse) আর `*.service.ts` (Prisma আর business rule)। Route পাতলা থাকে, service আসল কাজ করে।

## Error এক জায়গায়

Service `HttpError` throw করে (`notFound`, `forbidden`, `unauthorized` ...)। Express 5 নিজেই reject হওয়া async handler কে error middleware এ পাঠায়, তাই route এ try/catch নেই। `errorHandler` `HttpError`, `ZodError`, `MulterError` আর Prisma `P2025` কে একটা JSON shape এ বদলায়:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "path": "...", "message": "..." }] } }
```

অজানা কিছু হলে generic `500`, ভেতরের কোনো তথ্য leak হয় না।
