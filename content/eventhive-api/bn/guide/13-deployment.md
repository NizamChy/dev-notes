---
title: "Deployment (Vercel + Neon)"
summary: "Neon database, environment variable, auto-deploy, আর TypeScript 7 এর দুইটা fix।"
---

- **Neon**: serverless PostgreSQL। Vercel এর Neon integration দিয়ে `eventhive-db` বানানো হয়েছে, তাই `DATABASE_URL` automatic ভাবে Vercel এর env এ বসে গেছে।
- Vercel এ `JWT_SECRET` (random 96 char) আর `JWT_EXPIRES_IN=7d` set করা।
- Schema একবার `npm run db:init` দিয়ে Neon এ চালানো হয়েছে।
- Vercel Express detect করে `src/app.ts` এর `export default app` কে serverless function বানায়। Local এ `server.ts` `app.listen` করে।
- GitHub connected, তাই `git push` করলেই auto-deploy হয়।
- **TS 7 এর দুইটা fix:** `"types": ["*"]` (TS 6+ এ default types খালি), আর `auth.middleware.ts` এ `/// <reference path="../types/express.d.ts" />`, কারণ Vercel প্রতিটা file আলাদা করে compile করে।
