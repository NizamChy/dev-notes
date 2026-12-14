---
title: "Torongo কী, আর এর server নেই কেন"
summary: "হাজার হাজার free, official channel-এর live TV browser-এ। Static Astro site, আগে থেকে বানানো JSON, video সরাসরি broadcaster থেকে।"
---

Torongo (তরঙ্গ, "wave") একটা live TV website। প্রায় 170 টা দেশের হাজার হাজার free, official channel list করে (Bollywood, Hollywood আর Bangladesh আগে) আর browser-এ চালায়। সাথে একটা **Movies & series** page আছে, কী দেখবে সেটা খুঁজে পাওয়ার জন্য।

- Live: `https://torongo.pages.dev/` (Cloudflare Pages, মূল address)
- পুরনো address: `https://nizamchy.github.io/torongo/` (GitHub Pages, মূল address-এ redirect করে)

## মূল idea: সব কিছু build time-এ ঠিক হয়

```text
Build time (Node scripts, GitHub Actions, daily)        Run time (the browser)
──────────────────────────────────────────────          ──────────────────────
iptv-org API  ─┐                                         index.html + JS (Preact)
YouTube pages ─┼─► build-data.mjs ─► public/data/*.json ─► fetch JSON
Wikidata      ─┤                                          ─► play HLS straight from the broadcaster
epgshare01    ─┘                                          ─► or embed YouTube's own player
TMDB, YouTube API ─► build-movies.mjs ─► public/data/movies/*.json
```

- **Video কখনো site-এর মধ্য দিয়ে যায় না।** Browser প্রতিটা channel-এর HLS stream সরাসরি broadcaster থেকে চালায়, YouTube channel হলে YouTube-এর player।
- **Backend নেই, database নেই।** Page টা static HTML আর কিছু JSON file। Hosting free, server ছাড়াই scale করে।
- **Secret থাকে CI-তে।** API key (`TMDB_TOKEN`, `YT_API_KEY`) শুধু build script ব্যবহার করে; browser শুধু তৈরি JSON দেখে।

## Stack

| অংশ | কী ব্যবহার | কেন |
| --- | --- | --- |
| Site framework | Astro 7, static output | সাধারণ HTML page, JS শুধু যেখানে দরকার |
| UI | Preact 11, Astro island হিসেবে (`client:load`) | React-এর মতো API, bundle অনেক ছোট |
| Player | `hls.js/light`, দরকার হলে load | Browser নিজে HLS না চালাতে পারলে চালায় |
| Map | `d3-geo` + `topojson-client` + `world-atlas` (dev deps) | Map build time-এ project হয়, browser-এ map library লাগে না |
| Hosting | Cloudflare Pages + GitHub Pages | Free static hosting |
| Automation | GitHub Actions (daily cron + মাসে দুইবার cron) | Stream আবার check, data refresh, redeploy |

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

`public/data/` `.gitignore`-এ আছে: data প্রতিটা build-এ নতুন তৈরি হয়, কখনো commit হয় না।
