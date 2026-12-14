---
title: "Deployment, CI and tests"
summary: "Two Vercel projects from one repo, a build step that migrates and seeds, the Singapore region, and the checks that run on every pull request."
---

## Two Vercel projects, one repo

| Project | Root directory | URL |
| --- | --- | --- |
| `notension-web` | `apps/web` | https://notension-web.vercel.app |
| `notension-api` | `apps/api` | https://notension-api.vercel.app (Neon Postgres) |

Every pull request gets a preview deployment; merging to `main` deploys production.

## The API on Vercel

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

- **One function**: every path is rewritten to `/api`, whose `api/index.js` re-exports the bundled Hono app. Hono does the routing.
- **Migrate + seed at build time**, not at request time. The seed only loads demo data into empty modules, creates the `SUPER_ADMIN_PHONES` super admins and the demo staff accounts.
- **`sin1` (Singapore)**: the closest Vercel region to Bangladesh, so lower latency for its users.
- `maxDuration: 60` gives admin backup/restore enough time.
- esbuild bundles the app's own code; big dependencies are marked `--external` and loaded from `node_modules`.

## Env vars (names only)

- API: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CORS_ORIGINS`, `SMS_API_KEY`, `SMS_SENDER_ID`, `SUPER_ADMIN_PHONES`, `DEMO_LOGIN`.
- Web: `API_PROXY_TARGET`, `NEXT_PUBLIC_DEMO_ONLY_SERVICES`, `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, and the older per-service `NEXT_PUBLIC_*_URL` values.
- Reminder from the README: every `NEXT_PUBLIC_` variable is bundled into browser code, so it is public. The Maps key must be restricted to the site's domains.

## CI

```yaml
# .github/workflows/ci.yml
- run: npm ci
- run: npx turbo run lint typecheck test build
# Demo-mode smoke tests against the production build.
- run: npm run e2e
```

## Tests

- **Shared**: `pricing.test.ts` (delivery charge, discount caps, junk input).
- **API** (Vitest, in-memory PGlite + PostGIS, nothing to install): parity tests per module, `auth-orders.test.ts`, order tests for medicine/food/fashion, admin, service panels, backup/restore.
- **Web** (Vitest + Testing Library): typed API functions, hooks, every Zustand store (including the legacy migration), the demo adapter.
- **E2E** (Playwright): flows per module (`grocery.spec.ts`, `food.spec.ts`, `healthcare.spec.ts` ...) plus smoke and SSR checks, run against the production build in demo mode, so CI needs no database.

## A cost-aware Google Maps picker

The location picker (`src/components/shared/Map/LocationPicker.tsx`) is built to stay inside the free monthly Maps usage: the Maps script loads only when the picker opens, the pin stays fixed while the map moves, and the address is looked up only when the map stops moving (`idle` event), with results cached.
