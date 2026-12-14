---
title: "Architecture: duita app, ekta origin"
summary: "Frontend ar backend alada project, kintu browser shudhu Next.js er shathe kotha bole. Keno, seta ekhane."
---

```text
dream-craft-events-v2/
├── backend/    Express 5 API   (localhost:5000)  → Prisma 7 → PostgreSQL
└── frontend/   Next.js 16 app  (localhost:3000)  → App Router, TanStack Query, Zustand
```

Duita alada `package.json`, alada deploy. Root er `package.json` e shudhu shortcut script (`dev:backend`, `db:setup`, `install:all`).

## Request er rasta

```text
Browser ──► Next.js (3000)
              │  /api/*      ─┐
              │  /uploads/*  ─┴─ rewrite ──► Express (5000) ──► Postgres
              │
              └─ baki shob page Next.js nijei render kore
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

**Keno rewrite?** Browser jodi shorashori `api.example.com` e call korto, tahole:

- Auth cookie hoto **third-party cookie**. Safari ar notun Chrome egulo block kore, tai `SameSite=None; Secure` diyeo bhorsha nai.
- CORS preflight (OPTIONS) protita POST er age ekta extra round trip nito.
- Next.js er `proxy.ts` (route guard) cookie porte parto na, karon cookie ta onno domain er.

Rewrite e browser er kache shob kichu **same origin**. Cookie first-party, `SameSite=Lax` e kaj kore, ar Next.js server o cookie dekhte pay.

## Backend er gothon

```text
backend/src/
├── app.ts              createApp(): middleware + route mount (test e o eta use hoy)
├── server.ts           shudhu app.listen()
├── config/env.ts       env parse + check
├── lib/                prisma client, auth helper
├── middlewares/        auth, validate, error
└── modules/<feature>/  <feature>.routes.ts (route + logic eksathe)
```

EventHive e route → controller → service → repository chilo. Ekhane protita module e ekta `*.routes.ts` file, jekhane validation, logic ar Prisma call eksathe. Prisma nijei ekta query layer, tai alada repository lagche na. Boro logic gulo alada file e ber kora ache (`pricing.ts`, `chat.service.ts`, `nlu.ts`).

> Interview e bolte paro: "Layer er shonkhya project er size er upor nirbhor kore. Raw SQL e repository dorkar chilo, Prisma te seta already ache."

## `createApp()` ar `server.ts` alada keno?

```ts
// server.ts
createApp().listen(env.PORT);

// tests/api.test.ts
const app = createApp();
await request(app).get("/api/health");   // supertest, port chara
```

App banano ar port e listen kora alada thakle test e real server chalate hoy na, ar Vercel e `api/index.js` shudhu `createApp()` export kore.
