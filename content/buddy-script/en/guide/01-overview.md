---
title: "What the project is, and how a request travels"
summary: "Monorepo with web, api and e2e. The browser only talks to Next.js, which rewrites /api/* to Express."
---

Buddy Script is a small social feed built from supplied Login / Register / Feed HTML designs. Everything is TypeScript.

```text
apps/
  web/   Next.js 16 (App Router) · Tailwind 4 · shadcn/ui · TanStack Query · react-hook-form + zod
  api/   Express 5 · Prisma 6 · PostgreSQL · Redis (ioredis) · zod · sharp · Vercel Blob
  e2e/   Playwright end-to-end tests
design/  the original HTML/CSS/images
```

What a user can do: register, log in (with "remember me" and a demo account button), write text/image posts that are public or "only me", like posts, comments and replies, comment with one level of replies, follow people, search, and get notifications.

## The request path

```text
Browser ──► Next.js (same origin)  /api/*  ──rewrite──►  Express API  ──►  Prisma ──► PostgreSQL
                                                              └──► Redis (Following timeline cache, optional)
```

The browser never calls the API host directly. `next.config.ts` rewrites it:

```ts
// apps/web/next.config.ts
async rewrites() {
  return [
    { source: "/api/:path*", destination: `${API_URL}/api/:path*` },
    { source: "/uploads/:path*", destination: `${API_URL}/uploads/:path*` },
  ];
},
```

Why this matters:

- Auth cookies become **first-party** (same origin as the page), so `SameSite=Lax` works and no third-party-cookie or CORS trouble.
- The real API URL (`API_URL`, a server-only env var) is never shipped to the client.

## API structure

`create-app.ts` builds the Express app: `helmet`, `cors`, `compression`, JSON body limit `100kb`, `cookie-parser`, an origin guard, a global rate limiter, then one router per module.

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

Each module under `src/modules/<name>/` has `*.routes.ts` (HTTP, zod parsing) and `*.service.ts` (Prisma and business rules). Routes stay thin; services do the work.

## Errors in one place

Services throw `HttpError`s (`notFound`, `forbidden`, `unauthorized` ...). Express 5 forwards rejected async handlers to the error middleware by itself, so routes have no try/catch. `errorHandler` turns `HttpError`, `ZodError`, `MulterError` and Prisma `P2025` into one JSON shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "path": "...", "message": "..." }] } }
```

Anything unknown becomes a generic `500` with no internals leaked.
