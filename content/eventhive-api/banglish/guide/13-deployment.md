---
title: "Deployment (Vercel + Neon)"
summary: "Neon database, environment variable, auto-deploy, ar TypeScript 7 er duita fix."
---

- **Neon**: serverless PostgreSQL. Vercel er Neon integration diye `eventhive-db` banano hoyeche, tai `DATABASE_URL` automatic Vercel er env e boshe geche.
- Vercel e `JWT_SECRET` (random 96 char) ar `JWT_EXPIRES_IN=7d` set kora.
- Schema ekbar `npm run db:init` diye Neon e chalano hoyeche.
- Vercel Express detect kore `src/app.ts` er `export default app` ke serverless function banay. Local e `server.ts` `app.listen` kore.
- GitHub connected, tai `git push` korlei auto-deploy hoy.
- **TS 7 er duita fix:** `"types": ["*"]` (TS 6+ e default types khali), ar `auth.middleware.ts` e `/// <reference path="../types/express.d.ts" />`, karon Vercel prottek file alada compile kore.
