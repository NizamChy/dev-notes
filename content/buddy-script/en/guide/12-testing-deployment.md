---
title: "Tests, CI and deployment"
summary: "Vitest + Supertest against a real Postgres, Playwright e2e, GitHub Actions with service containers, two Vercel projects and Neon."
---

## Tests

- `apps/api/tests/*.test.ts`: Vitest + Supertest against a **real** database, not mocks. Examples of what they check:
  - weak passwords and duplicate emails are rejected; login sets `httpOnly` cookies and never returns the password hash
  - cross-origin writes are blocked (CSRF); `/api/admin` enforces RBAC
  - private posts are visible only to their author; only the author edits/deletes
  - likes are idempotent; comment/reply counters stay consistent
  - following timeline, celebrity fan-out on read, notifications retracted on unlike, search respects visibility, image job produces WebP + blur
- `apps/e2e`: Playwright specs for auth, posts and social flows.

## CI

`.github/workflows/ci.yml` runs on every push to `main` and every PR. It starts `postgres:16-alpine` and `redis:7-alpine` as **service containers**, then:

```text
npm ci (api, web, e2e)
db:deploy + db:seed           ← prisma migrate deploy + seed
API typecheck + Vitest
Web lint + next typegen + tsc --noEmit
Web build
Playwright against the production build
```

`concurrency: cancel-in-progress` cancels an older run on the same branch.

## Deployment

Two Vercel projects from one repo:

| Project | Root | Key env vars (names only) |
| --- | --- | --- |
| Web | `apps/web` | `API_URL` |
| API | `apps/api` | `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `JWT_ACCESS_SECRET`, `CORS_ORIGINS`, `BLOB_READ_WRITE_TOKEN`, `CRON_SECRET`, optional `REDIS_URL` |

The API uses Vercel's zero-config Express: the default export is the app.

```ts
// apps/api/src/index.ts
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(createApp());

export default app;
```

`trust proxy` makes `req.ip` the real client IP behind Vercel, which the rate limiter needs.

- **Database**: Neon serverless Postgres. Prisma uses the pooled `DATABASE_URL` at runtime and `directUrl = DATABASE_URL_UNPOOLED` for migrations (migrations need a direct connection, not a pooler).
- **Redis**: optional Upstash (`REDIS_URL` or `KV_URL`). Without it the Following tab is served from SQL.
- **Images**: Vercel Blob in production, local `uploads/` in development.
- **Env validation**: `config/env.ts` parses `process.env` with zod at startup and throws on a bad config, so a missing secret fails at boot, not on the first request.

Locally: `docker compose up -d` (Postgres + Redis), copy the `.env.example` files, `npm run setup`, then `npm run dev:api` and `npm run dev:web`.

Live: https://buddy-script-social.vercel.app (there is a "Continue with the demo account" button on the login page).
