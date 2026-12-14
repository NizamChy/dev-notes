---
title: "Service worker, caching headers and the daily deploy"
summary: "sw.js caches the app shell but never video; _headers sets cache times; GitHub Actions rebuilds daily and deploys to Cloudflare Pages and GitHub Pages, which redirects."
---

## Service worker

```js
// public/sw.js
// Hashed build files never change: cache first.
if (url.pathname.includes('/_astro/')) { ... }

// Page, channel data, icons: fresh from the network, the last copy when offline.
```

| Request | Strategy | Why |
| --- | --- | --- |
| `/_astro/*` (hashed JS/CSS) | Cache first | The file name changes when the content changes, so a cached copy is never stale |
| Page, `data/*.json`, icons | Network first, cache as fallback | Channel data changes daily; offline still opens |
| Other origins (streams, YouTube, logos) | Not touched (`return`) | Video is never cached |

`skipWaiting()` + `clients.claim()` make a new worker take over at once, and `activate` deletes old `torongo-*` caches. The worker is registered only off `localhost`, so it doesn't get in the way during development.

## Cache headers (Cloudflare Pages)

```text
// public/_headers
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
/data/*
  Cache-Control: public, max-age=300
/sw.js
  Cache-Control: no-cache
```

`sw.js` must never be cached, or users could be stuck on an old worker. GitHub Pages ignores this file.

## The daily build (`.github/workflows/deploy.yml`)

```yaml
# .github/workflows/deploy.yml
on:
  push:
    branches: [main]
  schedule:
    - cron: '30 1 * * *' # every day, 07:30 Bangladesh time: re-check every stream
```

1. `actions/cache` restores `node_modules/.cache/` (stream results, YouTube, Wikidata, TMDB, embed checks, last good movies).
2. On a **push** with saved results → `npm run data:quick` (fast). On the **schedule** → `npm run data` (full re-check).
3. `npm run movies` with the `TMDB_TOKEN` secret.
4. **Two builds of the same site**:
   - `npm run build` → `dist/` for GitHub Pages under `/torongo`, with `REDIRECT_TO` set.
   - `npx astro build --outDir dist-cf` with `BASE=/` → Cloudflare Pages at the root.
5. Deploy to GitHub Pages (`deploy-pages`) and to Cloudflare Pages with `wrangler pages deploy`. If the Cloudflare secrets aren't set, that job just skips.

The cache key is `data-cache-${{ github.run_id }}` with `restore-keys: data-cache-`: each run saves a new cache and restores the newest older one. A fixed key would never update, because GitHub caches are immutable.

`astro.config.mjs` reads `SITE` and `BASE` from the environment, which is how one codebase builds for both hosts.

## One main address

```js
// src/components/Canonical.astro
location.replace(target + location.pathname.slice(base.length) + location.search + location.hash);
```

- Every build writes `<link rel="canonical">` to the main address, so search engines index one copy.
- The GitHub Pages build (with `REDIRECT_TO`) also unregisters its service worker and redirects, keeping the path, query and `#channel`. A `<noscript>` meta refresh covers no-JS visitors.

## The curation job (`curate.yml`)

Runs on the 1st and 15th. It runs `curate-youtube.mjs` with `YT_API_KEY`, commits `youtube-videos.json` only if it changed, then:

```yaml
# .github/workflows/curate.yml
# A push made with the workflow token doesn't start other workflows, so start the deploy here.
gh workflow run deploy.yml --ref "${GITHUB_REF_NAME}"
```

GitHub doesn't trigger workflows from pushes made with `GITHUB_TOKEN` (to prevent loops), so the deploy has to be started explicitly.
