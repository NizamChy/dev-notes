---
title: "Deployment: duita Vercel project + Neon"
summary: "Express ekta serverless function hishebe, Next.js alada project, Neon Postgres, ar production e migration chalano."
---

| Part | Kothay |
| --- | --- |
| Frontend | Vercel project, root `frontend/` |
| API | Alada Vercel project, root `backend/` |
| Database | Neon Postgres (Singapore), Vercel Marketplace diye |

`main` e push korle duita project e nijer nijer deploy hoy.

## Express ke ekta function

```js
// backend/api/index.js
import { createApp } from "../dist/src/app.js";
export default createApp();
```

```json
{
  "buildCommand": "npm run build",
  "regions": ["sin1"],
  "functions": { "api/index.js": { "includeFiles": "uploads/seed/**", "maxDuration": 30 } },
  "rewrites": [{ "source": "/(.*)", "destination": "/api" }]
}
```

- Express app nijei ekta `(req, res)` handler, tai Vercel shorashori chalate pare. Shob path `/api` function e rewrite hoy, ar Express er router baki ta bujhe.
- `build` = `prisma generate && tsc`. Generated client `src/generated` e, tai build e banate hoy.
- `regions: ["sin1"]`: function ar DB duitai Singapore e. Dure thakle protita query te ~200ms extra latency.

## Frontend theke API

Frontend er env e `BACKEND_URL=https://dream-craft-events-api.vercel.app`. `next.config.ts` er rewrite `/api/*` ke okhane pathay (section 1). Browser API er URL jane na, shudhu frontend domain dekhe.

Ar `JWT_ACCESS_SECRET` duita project e **eki** hote hobe, noyto proxy.ts token verify korte parbe na.

## Production e migration

```bash
cd backend
npx vercel env pull .env.production.local --environment production   # gitignored
DATABASE_URL="<DATABASE_URL_UNPOOLED>" npx prisma migrate deploy
```

- `migrate deploy` shudhu baki migration chalay, kokhono reset kore na, notun migration o banay na. `migrate dev` production e kokhono na.
- **Unpooled URL** keno? Neon er pooled URL PgBouncer (transaction mode) diye jay. Migration advisory lock ar lomba transaction use kore, ja pooler er shathe bhalo chole na. App pooled URL use kore (onek chhoto connection), migration direct.
- Schema bodlale **age** migration, **tarpor** push. Ulto korle notun code purono table e column khuje 500 dibe.

## Env check

```ts
const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  ...
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) { /* kon variable bhul, print kore */ process.exit(1); }
```

Secret na thakle ba chhoto hole server **start e** bondho hoy, ar message e bole kon ta. Prothom login er shomoy rahosyomoy 500 er cheye eta bhalo. Env string hoy, tai `"true"` ke boolean e `transform` korte hoy.

## Production checklist

- `COOKIE_SECURE=true` (HTTPS e)
- `ENABLE_DEMO_LOGIN=false` jodi demo na chao
- `CLIENT_URL` asol frontend URL (CORS)
- Duita secret alada, 32+ character
