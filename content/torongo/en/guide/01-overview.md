---
title: "What Torongo is, and why it has no server"
summary: "Live TV in the browser from thousands of free, official channels. Static Astro site, JSON built ahead of time, video straight from the broadcaster."
---

Torongo (তরঙ্গ, "wave") is a live TV website. It lists thousands of free, official channels from about 170 countries (Bollywood, Hollywood and Bangladesh first) and plays them in the browser. There is also a **Movies & series** page for discovering what to watch.

- Live: `https://torongo.pages.dev/` (Cloudflare Pages, the main address)
- Old address: `https://nizamchy.github.io/torongo/` (GitHub Pages, it redirects to the main one)

## The big idea: everything is decided at build time

```text
Build time (Node scripts, GitHub Actions, daily)        Run time (the browser)
──────────────────────────────────────────────          ──────────────────────
iptv-org API  ─┐                                         index.html + JS (Preact)
YouTube pages ─┼─► build-data.mjs ─► public/data/*.json ─► fetch JSON
Wikidata      ─┤                                          ─► play HLS straight from the broadcaster
epgshare01    ─┘                                          ─► or embed YouTube's own player
TMDB, YouTube API ─► build-movies.mjs ─► public/data/movies/*.json
```

- **Video never passes through the site.** The browser plays each channel's HLS stream directly from the broadcaster, or YouTube's player for YouTube channels.
- **No backend, no database.** The page is static HTML plus JSON files. Hosting is free and scales without servers.
- **Secrets stay in CI.** API keys (`TMDB_TOKEN`, `YT_API_KEY`) are only used by build scripts; the browser only sees the finished JSON.

## Stack

| Part | Choice | Why |
| --- | --- | --- |
| Site framework | Astro 7, static output | Plain HTML pages, JS only where needed |
| UI | Preact 11 as an Astro island (`client:load`) | React-like API, much smaller bundle |
| Player | `hls.js/light`, loaded on demand | Plays HLS where the browser can't natively |
| Map | `d3-geo` + `topojson-client` + `world-atlas` (dev deps) | Map is projected at build time, no map library in the browser |
| Hosting | Cloudflare Pages + GitHub Pages | Free static hosting |
| Automation | GitHub Actions (daily cron + twice-a-month cron) | Re-check streams, refresh data, redeploy |

## Folder layout

```text
scripts/build-data.mjs      channels: fetch, filter, health-check, rank, write JSON
scripts/build-movies.mjs    movies & series catalogue (TMDB + YouTube)
scripts/curate-youtube.mjs  refresh the YouTube full-movie list
scripts/lib/                epg.mjs (TV guide), map.mjs, popularity.mjs, youtube.mjs
scripts/*.json              exclude.json, youtube.json, youtube-movies.json, youtube-videos.json
src/pages/                  index.astro (Live TV), movies.astro
src/components/             App.tsx, Movies.tsx, JumpDock.tsx, JumpSelect.tsx, Canonical.astro
src/lib/                    channels.ts, player.ts, movies.ts
public/                     sw.js, _headers, manifest.webmanifest, icons
.github/workflows/          deploy.yml, curate.yml
```

`public/data/` is in `.gitignore`: the data is generated on every build, never committed.
