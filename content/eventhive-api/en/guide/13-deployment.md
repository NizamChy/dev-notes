---
title: "Deployment (Vercel + Neon)"
summary: "Neon database, environment variables, auto-deploy, and two fixes for TypeScript 7."
---

- **Neon**: serverless PostgreSQL. `eventhive-db` was created through Vercel's Neon integration, so `DATABASE_URL` was added to Vercel's env automatically.
- `JWT_SECRET` (96 random chars) and `JWT_EXPIRES_IN=7d` are set in Vercel.
- The schema was run on Neon once with `npm run db:init`.
- Vercel detects Express and turns the `export default app` in `src/app.ts` into a serverless function. Locally, `server.ts` calls `app.listen`.
- GitHub is connected, so every `git push` triggers an auto-deploy.
- **Two TS 7 fixes:** `"types": ["*"]` (in TS 6+ the default types list is empty), and `/// <reference path="../types/express.d.ts" />` in `auth.middleware.ts`, because Vercel compiles each file separately.
