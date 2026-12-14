---
title: "Deployment: দুইটা Vercel project + Neon"
summary: "Express একটা serverless function হিসেবে, Next.js আলাদা project, Neon Postgres, আর production এ migration চালানো।"
---

| Part | কোথায় |
| --- | --- |
| Frontend | Vercel project, root `frontend/` |
| API | আলাদা Vercel project, root `backend/` |
| Database | Neon Postgres (Singapore), Vercel Marketplace দিয়ে |

`main` এ push করলে দুইটা project এ নিজের নিজের deploy হয়।

## Express কে একটা function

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

- Express app নিজেই একটা `(req, res)` handler, তাই Vercel সরাসরি চালাতে পারে। সব path `/api` function এ rewrite হয়, আর Express এর router বাকিটা বোঝে।
- `build` = `prisma generate && tsc`। Generated client `src/generated` এ, তাই build এ বানাতে হয়।
- `regions: ["sin1"]`: function আর DB দুইটাই Singapore এ। দূরে থাকলে প্রতিটা query তে ~200ms extra latency।

## Frontend থেকে API

Frontend এর env এ `BACKEND_URL=https://dream-craft-events-api.vercel.app`। `next.config.ts` এর rewrite `/api/*` কে ওখানে পাঠায় (section 1)। Browser API এর URL জানে না, শুধু frontend domain দেখে।

আর `JWT_ACCESS_SECRET` দুইটা project এ **একই** হতে হবে, নয়তো proxy.ts token verify করতে পারবে না।

## Production এ migration

```bash
cd backend
npx vercel env pull .env.production.local --environment production   # gitignored
DATABASE_URL="<DATABASE_URL_UNPOOLED>" npx prisma migrate deploy
```

- `migrate deploy` শুধু বাকি migration চালায়, কখনো reset করে না, নতুন migration ও বানায় না। `migrate dev` production এ কখনো না।
- **Unpooled URL** কেন? Neon এর pooled URL PgBouncer (transaction mode) দিয়ে যায়। Migration advisory lock আর লম্বা transaction use করে, যা pooler এর সাথে ভালো চলে না। App pooled URL use করে (অনেক ছোট connection), migration direct।
- Schema বদলালে **আগে** migration, **তারপর** push। উল্টো করলে নতুন code পুরনো table এ column খুঁজে 500 দেবে।

## Env check

```ts
const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  ...
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) { /* কোন variable ভুল, print করে */ process.exit(1); }
```

Secret না থাকলে বা ছোট হলে server **start এই** বন্ধ হয়, আর message এ বলে কোনটা। প্রথম login এর সময় রহস্যময় 500 এর চেয়ে এটা ভালো। Env string হয়, তাই `"true"` কে boolean এ `transform` করতে হয়।

## Production checklist

- `COOKIE_SECURE=true` (HTTPS এ)
- `ENABLE_DEMO_LOGIN=false` যদি demo না চাও
- `CLIENT_URL` আসল frontend URL (CORS)
- দুইটা secret আলাদা, 32+ character
