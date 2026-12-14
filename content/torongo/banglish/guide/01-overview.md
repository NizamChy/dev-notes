---
title: "Torongo ki, ar er server nai keno"
summary: "Hajar hajar free, official channel er live TV browser e. Static Astro site, age theke banano JSON, video shorashori broadcaster theke."
---

Torongo (তরঙ্গ, "wave") ekta live TV website. Pray 170 ta desher hajar hajar free, official channel list kore (Bollywood, Hollywood ar Bangladesh age) ar browser e chalay. Shathe ekta **Movies & series** page ache, ki dekhbe sheta khuje pawar jonno.

- Live: `https://torongo.pages.dev/` (Cloudflare Pages, mul address)
- Purono address: `https://nizamchy.github.io/torongo/` (GitHub Pages, mul address e redirect kore)

## Mul idea: shob kichu build time e thik hoy

```text
Build time (Node scripts, GitHub Actions, daily)        Run time (the browser)
──────────────────────────────────────────────          ──────────────────────
iptv-org API  ─┐                                         index.html + JS (Preact)
YouTube pages ─┼─► build-data.mjs ─► public/data/*.json ─► fetch JSON
Wikidata      ─┤                                          ─► play HLS straight from the broadcaster
epgshare01    ─┘                                          ─► or embed YouTube's own player
TMDB, YouTube API ─► build-movies.mjs ─► public/data/movies/*.json
```

- **Video kokhono site er moddhe diye jay na.** Browser protita channel er HLS stream shorashori broadcaster theke chalay, YouTube channel hole YouTube er player.
- **Backend nai, database nai.** Page ta static HTML ar kichu JSON file. Hosting free, server chara scale kore.
- **Secret thake CI te.** API key (`TMDB_TOKEN`, `YT_API_KEY`) shudhu build script use kore; browser shudhu toiri JSON dekhe.

## Stack

| Ongsho | Ki use | Keno |
| --- | --- | --- |
| Site framework | Astro 7, static output | Shadharon HTML page, JS shudhu jekhane dorkar |
| UI | Preact 11, Astro island hishebe (`client:load`) | React er moto API, bundle onek chhoto |
| Player | `hls.js/light`, dorkar hole load | Browser nije HLS na chalate parle chalay |
| Map | `d3-geo` + `topojson-client` + `world-atlas` (dev deps) | Map build time e project hoy, browser e map library lage na |
| Hosting | Cloudflare Pages + GitHub Pages | Free static hosting |
| Automation | GitHub Actions (daily cron + mashe duibar cron) | Stream abar check, data refresh, redeploy |

## Folder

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

`public/data/` `.gitignore` e ache: data protita build e notun toiri hoy, kokhono commit hoy na.
