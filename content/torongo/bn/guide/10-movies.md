---
title: "Movies & series: TMDB আর YouTube দিয়ে বানানো discovery page"
summary: "Video hosting নেই: build time-এ TMDB row আর detail, official YouTube channel-এর free full movie, last-good fallback, আর মাসে দুইবার curation job।"
---

`/movies/` মানুষকে কী দেখবে ঠিক করতে সাহায্য করে। এটা শুধু trailer আর official YouTube channel-এর নিজেদের publish করা free full movie চালায়।

## TMDB build time-এ, token কখনো browser-এ যায় না

```js
// scripts/build-movies.mjs
// The token is read from the environment or from a .env file in the project root. It never reaches the browser:
// everything the page needs is written to static JSON here.
```

- `TMDB_TOKEN` env var (বা GitHub Actions secret) শুধু Node script পড়ে।
- লম্বা token `Authorization: Bearer` হিসেবে যায়; ছোট হলে v3 `api_key` query parameter।
- `tmdb()` retry করে: **429**-এ `retry-after` পর্যন্ত অপেক্ষা; **5xx**-এ 4 বার পর্যন্ত back off; **401**-এ পরিষ্কার message দিয়ে থামে; **404**-এ `null` return।
- Row গুলো (Trending, Popular, In cinemas, Made in Bangladesh, Bollywood, Korean, genre …) `[id, title, subtitle, path, params, pages]`-এর একটা table। নতুন row মানে এক লাইন।
- একটা ছোট `pool(items, limit, fn)` সীমিত concurrency-তে request চালায়, stream checker-এর একই idea।

## Channel-এর মতোই compact format

```js
// scripts/build-movies.mjs
// home.json:  { updated, genres: [name], items: [item], rows: [{ id, title, subtitle, kind, items: [index] }] }
//   item: [id, kind, title, year, image, rating, genreIndexes, lang]
// details/<n>.json: { "<m|t><id>": detail } with shard n = id % SHARDS, loaded when a title is opened.
```

- Row একটা `items` array-এর **index** রাখে, তাই পাঁচ row-এ থাকা একটা film একবারই লেখা হয়।
- Detail (overview, cast, trailer, BD/IN/US/GB-তে কোথায় stream হয়) `id % 16` দিয়ে 16 shard-এ ভাগ, শুধু title খুললে fetch হয়।
- Detail 6 দিন cache থাকে (`DETAIL_TTL_DAYS`), তাই daily build TMDB-কে শুধু নতুন title-এর কথা জিজ্ঞেস করে।

## কখনো খালি না

```js
// scripts/build-movies.mjs
} catch (e) {
  console.warn(`TMDB failed: ${e.message}`);
  try {
    await rm(OUT, { recursive: true, force: true });
    await cp(LAST_GOOD, OUT, { recursive: true });
    restored = true;
```

সফল পুরো build-এর পর output `node_modules/.cache/torongo-movies/`-এ copy হয়। পরের বার TMDB down থাকলে খালি page ship না করে ঐ copy ফিরিয়ে আনা হয়। Token একেবারে না থাকলে শুধু YouTube row লেখা হয়।

## YouTube-এ free full movie

1. `scripts/youtube-movies.json` row অনুযায়ী official channel list করে (Bangla movie আর natok, Hindi, English, YouTube-এ Bangla OTT …)।
2. `scripts/curate-youtube.mjs` (`YT_API_KEY` লাগে) YouTube Data API ব্যবহার করে: channel-এর uploads playlist → নতুন 100 টা video → শুধু public, embeddable, age-restricted না, live না, যথেষ্ট লম্বা (channel প্রতি `minMinutes`), আর trailer/song/clip এর মতো title না। Channel প্রতি সর্বোচ্চ 80। Result `scripts/youtube-videos.json` হিসেবে commit হয়।
3. প্রতিটা build-এ `build-movies.mjs` YouTube-এর **oEmbed** endpoint দিয়ে প্রতিটা video check করে (401/403/404 → embed হবে না) আর উত্তর এক সপ্তাহ cache রাখে।
4. শেষ 14 দিনের video একটা **New on YouTube** row-তেও যায়।

YouTube title এলোমেলো ("X Full Movie | Hindi Dubbed | Actor")। `parseTitle()` কয়েকটা regex দিয়ে film-এর নাম কোন অংশে সেটা খোঁজে, আর কয়েকটা video একই নাম share করলে `serialTitle()` episode number যোগ করে।

ছোট detail: YouTube item-এ (kind 3) tuple-এর `rating` slot-এ **publish-এর দিন** থাকে (1970 থেকে দিন)। `src/lib/movies.ts`-এর `decode()` সেটা আবার `published` বানায়।

## Page

- Title খুললে URL-এ `#m550` (movie) বা `#t1399` (series) `pushState` দিয়ে লেখা হয়, তাই Back চাপলে sheet বন্ধ হয় আর link share করা যায়।
- Sheet হলো native `<dialog>`, `showModal()` দিয়ে খোলে (focus trap আর Esc free)।
- "My list" আর where-to-watch region `localStorage`-এ। Default region India, কারণ TMDB-তে Bangladesh-এর streaming data নেই।
- একটা Bangladeshi OTT app row app গুলোর নিজের site-এ link দেয় (Chorki, hoichoi, Binge …)।
