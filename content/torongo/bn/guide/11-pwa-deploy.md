---
title: "Service worker, cache header আর daily deploy"
summary: "sw.js app shell cache করে কিন্তু video কখনো না; _headers cache time ঠিক করে; GitHub Actions প্রতিদিন rebuild করে Cloudflare Pages আর GitHub Pages-এ deploy করে, GitHub Pages redirect করে।"
---

## Service worker

```js
// public/sw.js
// Hashed build files never change: cache first.
if (url.pathname.includes('/_astro/')) { ... }

// Page, channel data, icons: fresh from the network, the last copy when offline.
```

| Request | Strategy | কেন |
| --- | --- | --- |
| `/_astro/*` (hash করা JS/CSS) | Cache first | Content বদলালে file name বদলায়, তাই cache-এর copy কখনো পুরনো হয় না |
| Page, `data/*.json`, icon | Network first, fallback cache | Channel data প্রতিদিন বদলায়; offline-এও খোলে |
| অন্য origin (stream, YouTube, logo) | ধরা হয় না (`return`) | Video কখনো cache হয় না |

`skipWaiting()` + `clients.claim()` নতুন worker-কে সাথে সাথে দায়িত্ব নিতে দেয়, আর `activate` পুরনো `torongo-*` cache মুছে দেয়। Worker শুধু `localhost`-এর বাইরে register হয়, তাই development-এ ঝামেলা করে না।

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

`sw.js` কখনো cache হওয়া চলবে না, নাহলে user পুরনো worker-এ আটকে থাকতে পারে। GitHub Pages এই file উপেক্ষা করে।

## Daily build (`.github/workflows/deploy.yml`)

```yaml
# .github/workflows/deploy.yml
on:
  push:
    branches: [main]
  schedule:
    - cron: '30 1 * * *' # every day, 07:30 Bangladesh time: re-check every stream
```

1. `actions/cache` `node_modules/.cache/` ফিরিয়ে আনে (stream result, YouTube, Wikidata, TMDB, embed check, last good movies)।
2. Save করা result সহ **push** হলে → `npm run data:quick` (দ্রুত)। **Schedule**-এ → `npm run data` (পুরো re-check)।
3. `TMDB_TOKEN` secret দিয়ে `npm run movies`।
4. **একই site দুইবার build**:
   - `npm run build` → GitHub Pages-এর জন্য `/torongo`-এর নিচে `dist/`, `REDIRECT_TO` set করা।
   - `BASE=/` দিয়ে `npx astro build --outDir dist-cf` → root-এ Cloudflare Pages।
5. GitHub Pages-এ (`deploy-pages`) আর `wrangler pages deploy` দিয়ে Cloudflare Pages-এ deploy। Cloudflare secret set না থাকলে ঐ job শুধু skip করে।

Cache key হলো `data-cache-${{ github.run_id }}`, সাথে `restore-keys: data-cache-`: প্রতিটা run নতুন cache save করে আর আগের সবচেয়ে নতুনটা restore করে। Fixed key হলে কখনো update হতো না, কারণ GitHub cache immutable।

`astro.config.mjs` environment থেকে `SITE` আর `BASE` পড়ে, এভাবেই এক codebase দুই host-এর জন্য build হয়।

## একটাই মূল address

```js
// src/components/Canonical.astro
location.replace(target + location.pathname.slice(base.length) + location.search + location.hash);
```

- প্রতিটা build মূল address-এ `<link rel="canonical">` লেখে, তাই search engine একটাই copy index করে।
- GitHub Pages build (`REDIRECT_TO` সহ) নিজের service worker unregister করে আর redirect করে, path, query আর `#channel` রেখে। JS ছাড়া visitor-দের জন্য `<noscript>` meta refresh।

## Curation job (`curate.yml`)

প্রতি মাসের 1 আর 15 তারিখে চলে। `YT_API_KEY` দিয়ে `curate-youtube.mjs` চালায়, `youtube-videos.json` বদলালেই শুধু commit করে, তারপর:

```yaml
# .github/workflows/curate.yml
# A push made with the workflow token doesn't start other workflows, so start the deploy here.
gh workflow run deploy.yml --ref "${GITHUB_REF_NAME}"
```

`GITHUB_TOKEN` দিয়ে করা push থেকে GitHub অন্য workflow trigger করে না (loop ঠেকাতে), তাই deploy নিজে থেকে চালু করতে হয়।
