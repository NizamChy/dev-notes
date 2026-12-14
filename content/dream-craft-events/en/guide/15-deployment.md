---
title: "Deployment: two Vercel projects + Neon"
summary: "Express as one serverless function, Next.js as a separate project, Neon Postgres, and running migrations in production."
---

| Part | Where |
| --- | --- |
| Frontend | Vercel project, root `frontend/` |
| API | Separate Vercel project, root `backend/` |
| Database | Neon Postgres (Singapore), through the Vercel Marketplace |

Pushing to `main` triggers a deploy in each of the two projects.

## Express as one function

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

- An Express app is itself a `(req, res)` handler, so Vercel can run it directly. Every path is rewritten to the `/api` function, and Express's router handles the rest.
- `build` = `prisma generate && tsc`. The generated client is in `src/generated`, so it has to be created during the build.
- `regions: ["sin1"]`: the function and the DB are both in Singapore. If they were far apart, every query would add ~200ms of latency.

## From the frontend to the API

The frontend env has `BACKEND_URL=https://dream-craft-events-api.vercel.app`. The rewrite in `next.config.ts` sends `/api/*` there (section 1). The browser doesn't know the API's URL, it only sees the frontend domain.

Also, `JWT_ACCESS_SECRET` must be **the same** in both projects, otherwise proxy.ts can't verify the token.

## Migrations in production

```bash
cd backend
npx vercel env pull .env.production.local --environment production   # gitignored
DATABASE_URL="<DATABASE_URL_UNPOOLED>" npx prisma migrate deploy
```

- `migrate deploy` only runs the pending migrations. It never resets, and it never creates new migrations. Never use `migrate dev` in production.
- Why the **unpooled URL**? Neon's pooled URL goes through PgBouncer (transaction mode). Migrations use advisory locks and long transactions, which don't work well with the pooler. The app uses the pooled URL (many short connections), migrations go direct.
- When the schema changes, migrate **first**, **then** push. The other way round, new code would look for a column in the old table and return 500.

## Env check

```ts
const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  ...
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) { /* prints which variable is wrong */ process.exit(1); }
```

If a secret is missing or too short, the server stops **at startup**, and the message says which one. That's better than a mysterious 500 on the first login. Env values are strings, so `"true"` has to be turned into a boolean with `transform`.

## Production checklist

- `COOKIE_SECURE=true` (on HTTPS)
- `ENABLE_DEMO_LOGIN=false` if you don't want the demo
- `CLIENT_URL` set to the real frontend URL (CORS)
- The two secrets are different, 32+ characters
