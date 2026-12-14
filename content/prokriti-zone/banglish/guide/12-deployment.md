---
title: "Deployment, env var ar migration"
summary: "master e protita push e Netlify build kore. Kon env var ache, database change kivabe jay, ar ekta Windows er jhamela."
---

## Netlify

```toml
# netlify.toml
# Netlify detects Next.js and applies its Next.js runtime automatically.
[build]
  command = "npm run build"
  publish = ".next"

[build.environment]
  NODE_VERSION = "22"
```

- GitHub e `master` e protita push e build ar deploy.
- Netlify nijei Next.js chine runtime lagay, tai server action, proxy ar cached page er jonno alada config lage na.
- README theke: Windows theke `netlify deploy --build` chalio na, plugin er middleware bundling okhane fail kore. GitHub e push koro, Netlify Linux e build korbe.

## Environment variable (shudhu naam)

| Variable | Kothay use |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Duita client, ar `next.config.ts` e image host |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sessionClient` ar `proxy.ts` (shudhu admin login) |
| `SUPABASE_SECRET_KEY` | `serviceClient`, shudhu server |
| `ADMIN_EMAILS` | `/admin` er comma diye alada allowlist |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Optional notun order alert |

- `NEXT_PUBLIC_` value browser bundle e boshe jay. Secret key e prefix nai, tai kokhono jay na.
- Ashol value `.env.local` (git-ignored) ar Netlify settings e. `.env.example` e shudhu naam.
- Supabase key nai → seed catalog, order save hoy na. Telegram nai → order log hoy. App crash na kore kom kaj kore.

## Database change

```bash
npx supabase@latest db push --remote
```

Panch ta migration, kromanushare: orders + `place_order`; products + storage bucket; product seed; admin catalog (categories, slides, gallery, deal, stock, `adjust_stock`, notun `place_order`, `set_order_status`); dashboard. Schema o code: notun Supabase project e hubohu eki database.

## Build er shomoy

- Product ar category page `generateStaticParams` diye prerender, tai build Supabase theke ashol product list pore (key na thakle seed catalog theke build).
- `next.config.ts` e `cacheComponents: true` ar `partialPrefetching: true`.
- Tailwind v4 `@tailwindcss/turbopack` diye Turbopack CSS loader hishebe chole.

## Ashol launch er age (README checklist theke)

- Ashol admin email, hotline, WhatsApp ar Facebook (`src/lib/site.ts` e ekhono placeholder)
- Nijer product chobi (ekhon free-licence chobi, `/credits` e credit deya)
- Placeholder dam confirm, custom domain connect
- Pore: online payment (bKash / SSLCommerz) ar courier API
