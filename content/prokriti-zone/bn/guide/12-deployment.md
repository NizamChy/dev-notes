---
title: "Deployment, env var আর migration"
summary: "master-এ প্রতিটা push-এ Netlify build করে। কোন env var আছে, database change কীভাবে যায়, আর একটা Windows-এর ঝামেলা।"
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

- GitHub-এ `master`-এ প্রতিটা push-এ build আর deploy।
- Netlify নিজেই Next.js চিনে runtime লাগায়, তাই server action, proxy আর cached page-এর জন্য আলাদা config লাগে না।
- README থেকে: Windows থেকে `netlify deploy --build` চালিও না, plugin-এর middleware bundling ওখানে fail করে। GitHub-এ push করো, Netlify Linux-এ build করবে।

## Environment variable (শুধু নাম)

| Variable | কোথায় use |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | দুটো client, আর `next.config.ts`-এ image host |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sessionClient` আর `proxy.ts` (শুধু admin login) |
| `SUPABASE_SECRET_KEY` | `serviceClient`, শুধু server |
| `ADMIN_EMAILS` | `/admin`-এর comma দিয়ে আলাদা allowlist |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Optional নতুন order alert |

- `NEXT_PUBLIC_` value browser bundle-এ বসে যায়। Secret key-তে prefix নেই, তাই কখনো যায় না।
- আসল value `.env.local` (git-ignored) আর Netlify settings-এ। `.env.example`-এ শুধু নাম।
- Supabase key নেই → seed catalog, order save হয় না। Telegram নেই → order log হয়। App crash না করে কম কাজ করে।

## Database change

```bash
npx supabase@latest db push --remote
```

পাঁচটা migration, ক্রমানুসারে: orders + `place_order`; products + storage bucket; product seed; admin catalog (categories, slides, gallery, deal, stock, `adjust_stock`, নতুন `place_order`, `set_order_status`); dashboard। Schema-ও code: নতুন Supabase project-এ হুবহু একই database।

## Build-এর সময়

- Product আর category page `generateStaticParams` দিয়ে prerender, তাই build Supabase থেকে আসল product list পড়ে (key না থাকলে seed catalog থেকে build)।
- `next.config.ts`-এ `cacheComponents: true` আর `partialPrefetching: true`।
- Tailwind v4 `@tailwindcss/turbopack` দিয়ে Turbopack CSS loader হিসেবে চলে।

## আসল launch-এর আগে (README checklist থেকে)

- আসল admin email, hotline, WhatsApp আর Facebook (`src/lib/site.ts`-এ এখনো placeholder)
- নিজের product ছবি (এখন free-licence ছবি, `/credits`-এ credit দেওয়া)
- Placeholder দাম confirm, custom domain connect
- পরে: online payment (bKash / SSLCommerz) আর courier API
