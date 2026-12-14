---
title: "Test, CI ar deployment"
summary: "Ashol Postgres er upor Vitest + Supertest, Playwright e2e, service container shoho GitHub Actions, duita Vercel project ar Neon."
---

## Test

- `apps/api/tests/*.test.ts`: Vitest + Supertest, mock na, **ashol** database er upor. Ki ki check kore tar udahoron:
  - durbol password ar duplicate email reject; login `httpOnly` cookie set kore ar kokhono password hash ferot dey na
  - cross-origin write block (CSRF); `/api/admin` RBAC mane
  - private post shudhu author dekhe; shudhu author edit/delete kore
  - like idempotent; comment/reply counter thik thake
  - following timeline, celebrity fan-out on read, unlike e notification retract, search visibility mane, image job WebP + blur banay
- `apps/e2e`: auth, post ar social flow er Playwright spec.

## CI

`.github/workflows/ci.yml` `main` e protita push ar protita PR e chole. `postgres:16-alpine` ar `redis:7-alpine` **service container** hishebe chalu kore, tarpor:

```text
npm ci (api, web, e2e)
db:deploy + db:seed           ← prisma migrate deploy + seed
API typecheck + Vitest
Web lint + next typegen + tsc --noEmit
Web build
Playwright against the production build
```

`concurrency: cancel-in-progress` same branch er purono run cancel kore.

## Deployment

Ek repo theke duita Vercel project:

| Project | Root | Mul env var (shudhu naam) |
| --- | --- | --- |
| Web | `apps/web` | `API_URL` |
| API | `apps/api` | `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `JWT_ACCESS_SECRET`, `CORS_ORIGINS`, `BLOB_READ_WRITE_TOKEN`, `CRON_SECRET`, optional `REDIS_URL` |

API Vercel er zero-config Express use kore: default export-i app.

```ts
// apps/api/src/index.ts
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(createApp());

export default app;
```

`trust proxy` Vercel er pichone `req.ip` ke ashol client IP banay, rate limiter er eta lage.

- **Database**: Neon serverless Postgres. Runtime e Prisma pooled `DATABASE_URL` use kore, migration e `directUrl = DATABASE_URL_UNPOOLED` (migration e pooler na, direct connection lage).
- **Redis**: optional Upstash (`REDIS_URL` ba `KV_URL`). Na thakle Following tab SQL theke ashe.
- **Image**: production e Vercel Blob, development e local `uploads/`.
- **Env validation**: startup e `config/env.ts` zod diye `process.env` parse kore ar bhul config e throw kore, tai secret na thakle prothom request e na, boot ei fail kore.

Local e: `docker compose up -d` (Postgres + Redis), `.env.example` file gulo copy, `npm run setup`, tarpor `npm run dev:api` ar `npm run dev:web`.

Live: https://buddy-script-social.vercel.app (login page e "Continue with the demo account" button ache).
