---
title: "Project ta ki, ar ekta request kivabe jay"
summary: "web, api ar e2e niye monorepo. Browser shudhu Next.js er sathe kotha bole, Next.js /api/* ke Express e rewrite kore."
---

Buddy Script ekta chhoto social feed, deya Login / Register / Feed HTML design theke banano. Shob kichu TypeScript.

```text
apps/
  web/   Next.js 16 (App Router) · Tailwind 4 · shadcn/ui · TanStack Query · react-hook-form + zod
  api/   Express 5 · Prisma 6 · PostgreSQL · Redis (ioredis) · zod · sharp · Vercel Blob
  e2e/   Playwright end-to-end tests
design/  the original HTML/CSS/images
```

User ja korte pare: register, login ("remember me" ar demo account button shoho), text/image post likha (public ba "only me"), post, comment ar reply te like, ek level reply shoho comment, follow, search, ar notification.

## Request er poth

```text
Browser ──► Next.js (same origin)  /api/*  ──rewrite──►  Express API  ──►  Prisma ──► PostgreSQL
                                                              └──► Redis (Following timeline cache, optional)
```

Browser kokhono API host ke shorashori call kore na. `next.config.ts` rewrite kore:

```ts
// apps/web/next.config.ts
async rewrites() {
  return [
    { source: "/api/:path*", destination: `${API_URL}/api/:path*` },
    { source: "/uploads/:path*", destination: `${API_URL}/uploads/:path*` },
  ];
},
```

Keno eta joruri:

- Auth cookie **first-party** hoye jay (page er same origin), tai `SameSite=Lax` kaj kore, third-party cookie ba CORS er jhamela nai.
- Ashol API URL (`API_URL`, shudhu server er env var) kokhono client e jay na.

## API er gothon

`create-app.ts` Express app banay: `helmet`, `cors`, `compression`, JSON body limit `100kb`, `cookie-parser`, ekta origin guard, ekta global rate limiter, tarpor protita module er jonno ekta router.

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

`src/modules/<name>/` er protita module e `*.routes.ts` (HTTP, zod parse) ar `*.service.ts` (Prisma ar business rule). Route patla thake, service ashol kaj kore.

## Error ek jaygay

Service `HttpError` throw kore (`notFound`, `forbidden`, `unauthorized` ...). Express 5 nijei reject howa async handler ke error middleware e pathay, tai route e try/catch nai. `errorHandler` `HttpError`, `ZodError`, `MulterError` ar Prisma `P2025` ke ekta JSON shape e bodlay:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "path": "...", "message": "..." }] } }
```

Ojana kichu hole generic `500`, bhitorer kono tottho leak hoy na.
