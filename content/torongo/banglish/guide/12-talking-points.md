---
title: "Interview talking points"
summary: "Interview e Torongo explain korar point, script na."
---

> Mukhosto kore bolo na. Point gulo bujhe nijer bhashay bolo, ar parle code khule dekhao.

## Q1. Project ta ek minute e

- Live TV website: pray 170 desher hajar hajar free, official channel, shathe ekta movie discovery page
- Astro static site + Preact island, HLS er jonno hls.js, backend nai, database nai
- Shob data (channel, guide, map, movie) protidin GitHub Actions e Node script age theke build kore
- Video kokhono site er moddhe diye jay na: browser broadcaster er stream ba YouTube er embed chalay
- Hosting khoroch shunno; Cloudflare Pages mul address, GitHub Pages sheikhane redirect kore

## Q2. Server er bodole static keno?

- Data dine ekbar bodlay, user proti na → ekbar build, file hishebe serve
- Taka deya, scale ba secure korar moto kono server nai; CDN JSON je kono static file er moto-i druto dey
- API key (TMDB, YouTube) shudhu CI te use hoy, kokhono browser e jay na
- Trade-off: data shorbochcho ek din purono, ar user proti server state nai (favorite `localStorage` e)

## Q3. Stream chole kina kivabe jano?

- Age static filter: shudhu https, custom header na, paid/NSFW/closed channel na (`exclude.json`)
- Tarpor protita playlist e ashol fetch: status OK, CORS amader allow kore, redirect er poreo https, `#EXTM3U`, `http://` variant na
- Geo label er stream e 403/451 = "geo", rakha hoy kintu rank kom ar tag deya
- 48 worker er pool, 12 s timeout, result cache, tai push build `--no-check` use kore

## Q4. Player

- `usePlayer` hook: shorbochcho 3 link try, protitay 15 s timeout, shofol = prothom fragment buffer howa
- Native HLS thakle sheta, nahole dynamic `import()` diye `hls.js/light`
- User druto channel bodlale ekta token counter purono chesta ignore kore
- YouTube channel: `yt:<channelId>` → `live_stream?channel=` embed, mute `postMessage` diye

## Q5. Performance er shiddhanto

- Object er bodole tuple + bit flag + category index → JSON onek chhoto
- Dhape dhape load: age `meta.json`, kache scroll korle `channels.json` / `map.json` (IntersectionObserver)
- Guide 64 shard e, emon hash diye ja browser nijei hishab korte pare; movie detail 16 shard e
- Map build time e project kora → browser e map library nai
- Service worker: hash kora asset e cache-first, data te network-first, video kokhono na

## Q6. Resilience

- Bairer protita source er `node_modules/.cache` e cache ache, CI run er moddhe thake: kharap dine gotokaler data
- TMDB down → shesh shompurno movie build firiye ana
- YouTube lookup refuse → save kora channel id abar use
- Auto-tune dead channel skip kore (shorbochcho 6), tarpor "Next channel" button dekhay

## Q7. Ki improve kortam

- Health check ekhono purono GitHub Pages `Origin` pathay; mul address use kora uchit
- Shokaler check er por diner moddhe kichu stream more jay; client-side report ba dupure abar check kaje dito
- `App.tsx` pray 600 line; chhoto component e bhag kora (player stage, row, browse, map)
- Parser er jonno automated test (`parseTitle`, XMLTV time parsing, `nowNext`)
