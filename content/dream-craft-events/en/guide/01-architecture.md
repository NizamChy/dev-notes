---
title: "Architecture: two apps, one origin"
summary: "The frontend and backend are separate projects, but the browser only talks to Next.js. This page explains why."
---

```text
dream-craft-events-v2/
├── backend/    Express 5 API   (localhost:5000)  → Prisma 7 → PostgreSQL
└── frontend/   Next.js 16 app  (localhost:3000)  → App Router, TanStack Query, Zustand
```

Two separate `package.json` files, two separate deploys. The root `package.json` only has shortcut scripts (`dev:backend`, `db:setup`, `install:all`).

## The path of a request

```text
Browser ──► Next.js (3000)
              │  /api/*      ─┐
              │  /uploads/*  ─┴─ rewrite ──► Express (5000) ──► Postgres
              │
              └─ Next.js renders every other page itself
```

```ts
// frontend/next.config.ts
async rewrites() {
  return [
    { source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` },
    { source: "/uploads/:path*", destination: `${BACKEND_URL}/uploads/:path*` },
  ];
},
```

**Why a rewrite?** If the browser called `api.example.com` directly:

- The auth cookie would be a **third-party cookie**. Safari and newer Chrome block these, so you can't rely on it even with `SameSite=None; Secure`.
- A CORS preflight (OPTIONS) would add an extra round trip before every POST.
- Next.js's `proxy.ts` (route guard) could not read the cookie, because the cookie belongs to another domain.

With the rewrite, everything is **same origin** to the browser. The cookie is first-party, it works with `SameSite=Lax`, and the Next.js server can see the cookie too.

## How the backend is laid out

```text
backend/src/
├── app.ts              createApp(): middleware + route mount (tests use this too)
├── server.ts           only app.listen()
├── config/env.ts       env parse + check
├── lib/                prisma client, auth helper
├── middlewares/        auth, validate, error
└── modules/<feature>/  <feature>.routes.ts (route + logic together)
```

EventHive had route → controller → service → repository. Here each module has one `*.routes.ts` file, where validation, logic and Prisma calls sit together. Prisma is a query layer itself, so a separate repository isn't needed. The bigger pieces of logic are pulled out into their own files (`pricing.ts`, `chat.service.ts`, `nlu.ts`).

> You can say in an interview: "The number of layers depends on the size of the project. With raw SQL we needed a repository. Prisma already gives us that."

## Why are `createApp()` and `server.ts` separate?

```ts
// server.ts
createApp().listen(env.PORT);

// tests/api.test.ts
const app = createApp();
await request(app).get("/api/health");   // supertest, no port
```

When building the app and listening on a port are separate, tests don't need to run a real server, and on Vercel `api/index.js` only exports `createApp()`.
