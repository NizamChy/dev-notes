---
title: "Service worker, cache header ar daily deploy"
summary: "sw.js app shell cache kore kintu video kokhono na; _headers cache time thik kore; GitHub Actions protidin rebuild kore Cloudflare Pages ar GitHub Pages e deploy kore, GitHub Pages redirect kore."
---

## Service worker

```js
// public/sw.js
// Hashed build files never change: cache first.
if (url.pathname.includes('/_astro/')) { ... }

// Page, channel data, icons: fresh from the network, the last copy when offline.
```

| Request | Strategy | Keno |
| --- | --- | --- |
| `/_astro/*` (hash kora JS/CSS) | Cache first | Content bodlale file name bodlay, tai cache er copy kokhono purono hoy na |
| Page, `data/*.json`, icon | Network first, fallback cache | Channel data protidin bodlay; offline eo khole |
| Onno origin (stream, YouTube, logo) | Dhora hoy na (`return`) | Video kokhono cache hoy na |

`skipWaiting()` + `clients.claim()` notun worker ke shathe shathe dayitto nite dey, ar `activate` purono `torongo-*` cache muche dey. Worker shudhu `localhost` er baire register hoy, tai development e jhamela kore na.

## Cache header (Cloudflare Pages)

```text
// public/_headers
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
/data/*
  Cache-Control: public, max-age=300
/sw.js
  Cache-Control: no-cache
```

`sw.js` kokhono cache howa cholbe na, nahole user purono worker e atke thakte pare. GitHub Pages ei file ignore kore.

## Daily build (`.github/workflows/deploy.yml`)

```yaml
# .github/workflows/deploy.yml
on:
  push:
    branches: [main]
  schedule:
    - cron: '30 1 * * *' # every day, 07:30 Bangladesh time: re-check every stream
```

1. `actions/cache` `node_modules/.cache/` firiye ane (stream result, YouTube, Wikidata, TMDB, embed check, last good movies).
2. Save kora result shoho **push** hole → `npm run data:quick` (druto). **Schedule** e → `npm run data` (puro re-check).
3. `TMDB_TOKEN` secret diye `npm run movies`.
4. **Eki site duibar build**:
   - `npm run build` → GitHub Pages er jonno `/torongo` er niche `dist/`, `REDIRECT_TO` set kora.
   - `BASE=/` diye `npx astro build --outDir dist-cf` → root e Cloudflare Pages.
5. GitHub Pages e (`deploy-pages`) ar `wrangler pages deploy` diye Cloudflare Pages e deploy. Cloudflare secret set na thakle oi job shudhu skip kore.

Cache key holo `data-cache-${{ github.run_id }}`, shathe `restore-keys: data-cache-`: protita run notun cache save kore ar ager shobcheye notun ta restore kore. Fixed key hole kokhono update hoto na, karon GitHub cache immutable.

`astro.config.mjs` environment theke `SITE` ar `BASE` pore, evabei ek codebase dui host er jonno build hoy.

## Ekta-i mul address

```js
// src/components/Canonical.astro
location.replace(target + location.pathname.slice(base.length) + location.search + location.hash);
```

- Protita build mul address e `<link rel="canonical">` lekhe, tai search engine ekta-i copy index kore.
- GitHub Pages build (`REDIRECT_TO` shoho) nijer service worker unregister kore ar redirect kore, path, query ar `#channel` rekhe. JS chara visitor der jonno `<noscript>` meta refresh.

## Curation job (`curate.yml`)

Proti mashe 1 ar 15 tarikh e chole. `YT_API_KEY` diye `curate-youtube.mjs` chalay, `youtube-videos.json` bodlalei shudhu commit kore, tarpor:

```yaml
# .github/workflows/curate.yml
# A push made with the workflow token doesn't start other workflows, so start the deploy here.
gh workflow run deploy.yml --ref "${GITHUB_REF_NAME}"
```

`GITHUB_TOKEN` diye kora push theke GitHub onno workflow trigger kore na (loop thekate), tai deploy nije theke chalu korte hoy.
