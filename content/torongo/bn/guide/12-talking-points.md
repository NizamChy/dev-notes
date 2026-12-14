---
title: "Interview talking points"
summary: "Interview-এ Torongo explain করার point, script না।"
---

> মুখস্থ করে বলো না। Point গুলো বুঝে নিজের ভাষায় বলো, আর পারলে code খুলে দেখাও।

## Q1. Project টা এক মিনিটে

- Live TV website: প্রায় 170 দেশের হাজার হাজার free, official channel, সাথে একটা movie discovery page
- Astro static site + Preact island, HLS-এর জন্য hls.js, backend নেই, database নেই
- সব data (channel, guide, map, movie) প্রতিদিন GitHub Actions-এ Node script আগে থেকে build করে
- Video কখনো site-এর মধ্য দিয়ে যায় না: browser broadcaster-এর stream বা YouTube-এর embed চালায়
- Hosting খরচ শূন্য; Cloudflare Pages মূল address, GitHub Pages সেখানে redirect করে

## Q2. Server-এর বদলে static কেন?

- Data দিনে একবার বদলায়, user প্রতি না → একবার build, file হিসেবে serve
- টাকা দেওয়া, scale বা secure করার মতো কোনো server নেই; CDN JSON যেকোনো static file-এর মতোই দ্রুত দেয়
- API key (TMDB, YouTube) শুধু CI-তে ব্যবহার হয়, কখনো browser-এ যায় না
- Trade-off: data সর্বোচ্চ এক দিন পুরনো, আর user প্রতি server state নেই (favorite `localStorage`-এ)

## Q3. Stream চলে কিনা কীভাবে জানো?

- আগে static filter: শুধু https, custom header না, paid/NSFW/closed channel না (`exclude.json`)
- তারপর প্রতিটা playlist-এ আসল fetch: status OK, CORS আমাদের allow করে, redirect-এর পরেও https, `#EXTM3U`, `http://` variant না
- Geo label-এর stream-এ 403/451 = "geo", রাখা হয় কিন্তু rank কম আর tag দেওয়া
- 48 worker-এর pool, 12 s timeout, result cache, তাই push build `--no-check` ব্যবহার করে

## Q4. Player

- `usePlayer` hook: সর্বোচ্চ 3 link চেষ্টা, প্রতিটায় 15 s timeout, সফল = প্রথম fragment buffer হওয়া
- Native HLS থাকলে সেটা, নাহলে dynamic `import()` দিয়ে `hls.js/light`
- User দ্রুত channel বদলালে একটা token counter পুরনো চেষ্টা উপেক্ষা করে
- YouTube channel: `yt:<channelId>` → `live_stream?channel=` embed, mute `postMessage` দিয়ে

## Q5. Performance-এর সিদ্ধান্ত

- Object-এর বদলে tuple + bit flag + category index → JSON অনেক ছোট
- ধাপে ধাপে load: আগে `meta.json`, কাছে scroll করলে `channels.json` / `map.json` (IntersectionObserver)
- Guide 64 shard-এ, এমন hash দিয়ে যা browser নিজেই হিসাব করতে পারে; movie detail 16 shard-এ
- Map build time-এ project করা → browser-এ map library নেই
- Service worker: hash করা asset-এ cache-first, data-তে network-first, video কখনো না

## Q6. Resilience

- বাইরের প্রতিটা source-এর `node_modules/.cache`-এ cache আছে, CI run-এর মধ্যে থাকে: খারাপ দিনে গতকালের data
- TMDB down → শেষ সম্পূর্ণ movie build ফিরিয়ে আনা
- YouTube lookup refuse → save করা channel id আবার ব্যবহার
- Auto-tune dead channel skip করে (সর্বোচ্চ 6), তারপর "Next channel" button দেখায়

## Q7. কী improve করতাম

- Health check এখনো পুরনো GitHub Pages `Origin` পাঠায়; মূল address ব্যবহার করা উচিত
- সকালের check-এর পর দিনের মধ্যে কিছু stream মরে যায়; client-side report বা দুপুরে আবার check কাজে দিত
- `App.tsx` প্রায় 600 লাইন; ছোট component-এ ভাগ করা (player stage, row, browse, map)
- Parser-এর জন্য automated test (`parseTitle`, XMLTV time parsing, `nowNext`)
