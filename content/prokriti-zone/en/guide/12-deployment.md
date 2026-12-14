---
title: "Deployment, env vars and migrations"
summary: "Netlify builds every push to master. Which env vars exist, how the database changes ship, and one Windows gotcha."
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

- Every push to `master` on GitHub triggers a build and deploy.
- Netlify detects Next.js and applies its Next.js runtime by itself, so server actions, the proxy and cached pages need no extra config.
- From the README: don't run `netlify deploy --build` from Windows, the plugin's middleware bundling fails there. Push to GitHub and let Netlify build on Linux.

## Environment variables (names only)

| Variable | Where it is used |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Both clients, and the image host in `next.config.ts` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sessionClient` and `proxy.ts` (admin login only) |
| `SUPABASE_SECRET_KEY` | `serviceClient`, server only |
| `ADMIN_EMAILS` | Comma-separated allowlist for `/admin` |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Optional new-order alerts |

- `NEXT_PUBLIC_` values are inlined into the browser bundle. The secret key has no prefix, so it never is.
- Real values live in `.env.local` (git-ignored) and in Netlify's settings. `.env.example` only has the names.
- Missing Supabase keys → seed catalog and orders not saved. Missing Telegram → orders logged. The app degrades instead of crashing.

## Database changes

```bash
npx supabase@latest db push --remote
```

Five migrations, in order: orders + `place_order`; products + storage bucket; product seed; admin catalog (categories, slides, gallery, deal, stock, `adjust_stock`, new `place_order`, `set_order_status`); dashboard. Schema is code: a fresh Supabase project gets the exact same database.

## Build-time behaviour

- Product and category pages are prerendered via `generateStaticParams`, so the build reads the real product list from Supabase (without the keys it builds from the seed catalog).
- `cacheComponents: true` and `partialPrefetching: true` are set in `next.config.ts`.
- Tailwind v4 runs through `@tailwindcss/turbopack` as a Turbopack CSS loader.

## Before a real launch (from the README checklist)

- Real admin email, hotline, WhatsApp and Facebook (`src/lib/site.ts` still has placeholders)
- Own product photos (current ones are free-licence, credited at `/credits`)
- Confirm placeholder prices, connect a custom domain
- Later: online payment (bKash / SSLCommerz) and a courier API
