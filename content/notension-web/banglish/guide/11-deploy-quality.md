---
title: "Deployment, CI ar test"
summary: "Ek repo theke duita Vercel project, build step e migrate ar seed, Singapore region, ar protita pull request e je check chole."
---

## Ek repo, duita Vercel project

| Project | Root directory | URL |
| --- | --- | --- |
| `notension-web` | `apps/web` | https://notension-web.vercel.app |
| `notension-api` | `apps/api` | https://notension-api.vercel.app (Neon Postgres) |

Protita pull request ekta preview deployment pay; `main` e merge korle production deploy hoy.

## Vercel e API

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

- **Ekta function**: shob path `/api` e rewrite hoy, jar `api/index.js` bundle kora Hono app re-export kore. Routing Hono kore.
- **Build er shomoy migrate + seed**, request er shomoy na. Seed shudhu khali module e demo data dey, `SUPER_ADMIN_PHONES` er super admin ar demo staff account banay.
- **`sin1` (Singapore)**: Bangladesh er shobcheye kacher Vercel region, tai user der latency kom.
- `maxDuration: 60` admin backup/restore ke jothesto shomoy dey.
- esbuild app er nijer code bundle kore; boro dependency `--external`, `node_modules` theke load hoy.

## Env var (shudhu nam)

- API: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CORS_ORIGINS`, `SMS_API_KEY`, `SMS_SENDER_ID`, `SUPER_ADMIN_PHONES`, `DEMO_LOGIN`.
- Web: `API_PROXY_TARGET`, `NEXT_PUBLIC_DEMO_ONLY_SERVICES`, `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, ar purono service proti `NEXT_PUBLIC_*_URL`.
- README er mone korano: protita `NEXT_PUBLIC_` variable browser code e bundle hoy, mane public. Maps key site er domain e restrict korte hobe.

## CI

```yaml
# .github/workflows/ci.yml
- run: npm ci
- run: npx turbo run lint typecheck test build
# Demo-mode smoke tests against the production build.
- run: npm run e2e
```

## Test

- **Shared**: `pricing.test.ts` (delivery charge, discount er shima, aboljabol input).
- **API** (Vitest, in-memory PGlite + PostGIS, kichu install lage na): module proti parity test, `auth-orders.test.ts`, medicine/food/fashion er order test, admin, service panel, backup/restore.
- **Web** (Vitest + Testing Library): typed API function, hook, protita Zustand store (legacy migration shoho), demo adapter.
- **E2E** (Playwright): module proti flow (`grocery.spec.ts`, `food.spec.ts`, `healthcare.spec.ts` ...) ar smoke ar SSR check, production build er upor demo mode e, tai CI te database lage na.

## Khoroch-shocheton Google Maps picker

Location picker (`src/components/shared/Map/LocationPicker.tsx`) Maps er free monthly usage er bhitore thakar jonno banano: picker khulle tobei Maps script load hoy, map nore kintu pin sthir thake, ar map thamle tobei (`idle` event) address khoja hoy, result cache kore.
