---
title: "Architecture: দুইটা app, একটা origin"
summary: "Frontend আর backend আলাদা project, কিন্তু browser শুধু Next.js এর সাথে কথা বলে। কেন, সেটা এখানে।"
---

```text
dream-craft-events-v2/
├── backend/    Express 5 API   (localhost:5000)  → Prisma 7 → PostgreSQL
└── frontend/   Next.js 16 app  (localhost:3000)  → App Router, TanStack Query, Zustand
```

দুইটা আলাদা `package.json`, আলাদা deploy। Root এর `package.json` এ শুধু shortcut script (`dev:backend`, `db:setup`, `install:all`)।

## Request এর রাস্তা

```text
Browser ──► Next.js (3000)
              │  /api/*      ─┐
              │  /uploads/*  ─┴─ rewrite ──► Express (5000) ──► Postgres
              │
              └─ বাকি সব page Next.js নিজেই render করে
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

**কেন rewrite?** Browser যদি সরাসরি `api.example.com` এ call করত, তাহলে:

- Auth cookie হতো **third-party cookie**। Safari আর নতুন Chrome এগুলো block করে, তাই `SameSite=None; Secure` দিয়েও ভরসা নেই।
- CORS preflight (OPTIONS) প্রতিটা POST এর আগে একটা extra round trip নিত।
- Next.js এর `proxy.ts` (route guard) cookie পড়তে পারত না, কারণ cookie টা অন্য domain এর।

Rewrite এ browser এর কাছে সব কিছু **same origin**। Cookie first-party, `SameSite=Lax` এ কাজ করে, আর Next.js server ও cookie দেখতে পায়।

## Backend এর গঠন

```text
backend/src/
├── app.ts              createApp(): middleware + route mount (test এ ও এটা use হয়)
├── server.ts           শুধু app.listen()
├── config/env.ts       env parse + check
├── lib/                prisma client, auth helper
├── middlewares/        auth, validate, error
└── modules/<feature>/  <feature>.routes.ts (route + logic একসাথে)
```

EventHive এ route → controller → service → repository ছিল। এখানে প্রতিটা module এ একটা `*.routes.ts` file, যেখানে validation, logic আর Prisma call একসাথে। Prisma নিজেই একটা query layer, তাই আলাদা repository লাগছে না। বড় logic গুলো আলাদা file এ বের করা আছে (`pricing.ts`, `chat.service.ts`, `nlu.ts`)।

> Interview এ বলতে পারো: "Layer এর সংখ্যা project এর size এর উপর নির্ভর করে। Raw SQL এ repository দরকার ছিল, Prisma তে সেটা already আছে।"

## `createApp()` আর `server.ts` আলাদা কেন?

```ts
// server.ts
createApp().listen(env.PORT);

// tests/api.test.ts
const app = createApp();
await request(app).get("/api/health");   // supertest, port ছাড়া
```

App বানানো আর port এ listen করা আলাদা থাকলে test এ real server চালাতে হয় না, আর Vercel এ `api/index.js` শুধু `createApp()` export করে।
