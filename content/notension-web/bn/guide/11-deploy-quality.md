---
title: "Deployment, CI আর test"
summary: "এক repo থেকে দুটো Vercel project, build step-এ migrate আর seed, Singapore region, আর প্রতিটা pull request-এ যে check চলে।"
---

## এক repo, দুটো Vercel project

| Project | Root directory | URL |
| --- | --- | --- |
| `notension-web` | `apps/web` | https://notension-web.vercel.app |
| `notension-api` | `apps/api` | https://notension-api.vercel.app (Neon Postgres) |

প্রতিটা pull request একটা preview deployment পায়; `main`-এ merge করলে production deploy হয়।

## Vercel-এ API

```json
// apps/api/vercel.json
{
  "buildCommand": "npm run vercel-build",
  "regions": ["sin1"],
  "functions": { "api/index.js": { "maxDuration": 60 } },
  "rewrites": [{ "source": "/(.*)", "destination": "/api" }]
}
```

```json
// apps/api/package.json (scripts)
"build": "esbuild src/vercel.ts --bundle --platform=node --format=esm --target=node22 --outfile=dist/vercel.js --external:pg --external:hono ...",
"vercel-build": "npm run db:seed && npm run build"
```

- **একটা function**: সব path `/api`-এ rewrite হয়, যার `api/index.js` bundle করা Hono app re-export করে। Routing Hono করে।
- **Build-এর সময় migrate + seed**, request-এর সময় না। Seed শুধু খালি module-এ demo data দেয়, `SUPER_ADMIN_PHONES`-এর super admin আর demo staff account বানায়।
- **`sin1` (Singapore)**: বাংলাদেশের সবচেয়ে কাছের Vercel region, তাই user-দের latency কম।
- `maxDuration: 60` admin backup/restore-কে যথেষ্ট সময় দেয়।
- esbuild app-এর নিজের code bundle করে; বড় dependency `--external`, `node_modules` থেকে load হয়।

## Env var (শুধু নাম)

- API: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CORS_ORIGINS`, `SMS_API_KEY`, `SMS_SENDER_ID`, `SUPER_ADMIN_PHONES`, `DEMO_LOGIN`।
- Web: `API_PROXY_TARGET`, `NEXT_PUBLIC_DEMO_ONLY_SERVICES`, `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, আর পুরোনো service প্রতি `NEXT_PUBLIC_*_URL`।
- README-র মনে করানো: প্রতিটা `NEXT_PUBLIC_` variable browser code-এ bundle হয়, মানে public। Maps key site-এর domain-এ restrict করতে হবে।

## CI

```yaml
# .github/workflows/ci.yml
- run: npm ci
- run: npx turbo run lint typecheck test build
# Demo-mode smoke tests against the production build.
- run: npm run e2e
```

## Test

- **Shared**: `pricing.test.ts` (delivery charge, discount-এর সীমা, আবোলতাবোল input)।
- **API** (Vitest, in-memory PGlite + PostGIS, কিছু install লাগে না): module প্রতি parity test, `auth-orders.test.ts`, medicine/food/fashion-এর order test, admin, service panel, backup/restore।
- **Web** (Vitest + Testing Library): typed API function, hook, প্রতিটা Zustand store (legacy migration সহ), demo adapter।
- **E2E** (Playwright): module প্রতি flow (`grocery.spec.ts`, `food.spec.ts`, `healthcare.spec.ts` ...) আর smoke ও SSR check, production build-এর উপর demo mode-এ, তাই CI-তে database লাগে না।

## খরচ-সচেতন Google Maps picker

Location picker (`src/components/shared/Map/LocationPicker.tsx`) Maps-এর free monthly usage-এর ভেতরে থাকার জন্য বানানো: picker খুললে তবেই Maps script load হয়, map নড়ে কিন্তু pin স্থির থাকে, আর map থামলে তবেই (`idle` event) address খোঁজা হয়, result cache করে।
