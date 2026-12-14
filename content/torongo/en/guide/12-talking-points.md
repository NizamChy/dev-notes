---
title: "Interview talking points"
summary: "Points for explaining Torongo in an interview, not a script."
---

> Don't recite. Understand the points, say them in your own words, and open the code if you can.

## Q1. The project in one minute

- Live TV website: thousands of free, official channels from ~170 countries, plus a movie discovery page
- Astro static site + Preact island, hls.js for HLS, no backend and no database
- All data (channels, guide, map, movies) is built ahead of time by Node scripts in GitHub Actions, every day
- Video never passes through the site: the browser plays the broadcaster's stream or YouTube's embed
- Hosting costs nothing; Cloudflare Pages is the main address, GitHub Pages redirects to it

## Q2. Why static instead of a server?

- The data changes once a day, not per user → build once, serve as files
- No server to pay for, scale, or secure; a CDN serves JSON as fast as any static file
- API keys (TMDB, YouTube) are used only in CI, never shipped to the browser
- Trade-off: data is up to a day old, and there is no per-user server state (favorites live in `localStorage`)

## Q3. How do you know a stream works?

- Static filter first: https only, no custom headers, no paid/NSFW/closed channels (`exclude.json`)
- Then a real fetch per playlist: status OK, CORS allows us, still https after redirects, `#EXTM3U`, no `http://` variants
- 403/451 on a geo-labelled stream = "geo", kept but ranked lower and tagged
- 48-worker pool, 12 s timeout, results cached so push builds use `--no-check`

## Q4. The player

- `usePlayer` hook: try up to 3 links, 15 s timeout each, success = first fragment buffered
- Native HLS where available, otherwise `hls.js/light` loaded with a dynamic `import()`
- A token counter ignores stale attempts when the user zaps quickly
- YouTube channels: `yt:<channelId>` → `live_stream?channel=` embed, mute via `postMessage`

## Q5. Performance choices

- Tuples + bit flags + category indexes instead of objects → much smaller JSON
- Staged loading: `meta.json` first, `channels.json` / `map.json` when scrolled near (IntersectionObserver)
- Guide split into 64 shards by a hash the browser can compute itself; movie details in 16 shards
- Map projected at build time → no map library in the browser
- Service worker: cache-first for hashed assets, network-first for data, never video

## Q6. Resilience

- Every outside source has a cache in `node_modules/.cache`, kept between CI runs: a bad day reuses yesterday's data
- TMDB down → restore the last complete movie build
- YouTube lookup refused → reuse the saved channel id
- Auto-tune skips dead channels (max 6), then shows a "Next channel" button

## Q7. What I'd improve

- The health check still sends the old GitHub Pages `Origin`; it should use the main address
- Some streams die during the day after the morning check; a client-side report or a mid-day re-check would help
- `App.tsx` is ~600 lines; split into smaller components (player stage, rows, browse, map)
- Automated tests for the parsers (`parseTitle`, XMLTV time parsing, `nowNext`)
