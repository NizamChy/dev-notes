---
title: "Test, CI আর deployment"
summary: "আসল Postgres এর উপর Vitest + Supertest, Playwright e2e, service container সহ GitHub Actions, দুইটা Vercel project আর Neon।"
---

## Test

- `apps/api/tests/*.test.ts`: Vitest + Supertest, mock না, **আসল** database এর উপর। কী কী check করে তার উদাহরণ:
  - দুর্বল password আর duplicate email reject; login `httpOnly` cookie set করে আর কখনো password hash ফেরত দেয় না
  - cross-origin write block (CSRF); `/api/admin` RBAC মানে
  - private post শুধু author দেখে; শুধু author edit/delete করে
  - like idempotent; comment/reply counter ঠিক থাকে
  - following timeline, celebrity fan-out on read, unlike এ notification retract, search visibility মানে, image job WebP + blur বানায়
- `apps/e2e`: auth, post আর social flow এর Playwright spec।

## CI

`.github/workflows/ci.yml` `main` এ প্রতিটা push আর প্রতিটা PR এ চলে। `postgres:16-alpine` আর `redis:7-alpine` **service container** হিসেবে চালু করে, তারপর:

```text
npm ci (api, web, e2e)
db:deploy + db:seed           ← prisma migrate deploy + seed
API typecheck + Vitest
Web lint + next typegen + tsc --noEmit
Web build
Playwright against the production build
```

`concurrency: cancel-in-progress` একই branch এর পুরনো run cancel করে।

## Deployment

এক repo থেকে দুইটা Vercel project:

| Project | Root | মূল env var (শুধু নাম) |
| --- | --- | --- |
| Web | `apps/web` | `API_URL` |
| API | `apps/api` | `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `JWT_ACCESS_SECRET`, `CORS_ORIGINS`, `BLOB_READ_WRITE_TOKEN`, `CRON_SECRET`, optional `REDIS_URL` |

API Vercel এর zero-config Express ব্যবহার করে: default export ই app।

```ts
// apps/api/src/index.ts
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(createApp());

export default app;
```

`trust proxy` Vercel এর পেছনে `req.ip` কে আসল client IP বানায়, rate limiter এর এটা লাগে।

- **Database**: Neon serverless Postgres। Runtime এ Prisma pooled `DATABASE_URL` ব্যবহার করে, migration এ `directUrl = DATABASE_URL_UNPOOLED` (migration এ pooler না, direct connection লাগে)।
- **Redis**: optional Upstash (`REDIS_URL` বা `KV_URL`)। না থাকলে Following tab SQL থেকে আসে।
- **Image**: production এ Vercel Blob, development এ local `uploads/`।
- **Env validation**: startup এ `config/env.ts` zod দিয়ে `process.env` parse করে আর ভুল config এ throw করে, তাই secret না থাকলে প্রথম request এ না, boot এই fail করে।

Local এ: `docker compose up -d` (Postgres + Redis), `.env.example` file গুলো copy, `npm run setup`, তারপর `npm run dev:api` আর `npm run dev:web`।

Live: https://buddy-script-social.vercel.app (login page এ "Continue with the demo account" button আছে)।
