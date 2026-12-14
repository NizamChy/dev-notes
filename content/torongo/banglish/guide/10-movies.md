---
title: "Movies & series: TMDB ar YouTube diye banano discovery page"
summary: "Video hosting nai: build time e TMDB row ar detail, official YouTube channel er free full movie, last-good fallback, ar mashe duibar curation job."
---

`/movies/` manush ke ki dekhbe thik korte shahajjo kore. Eta shudhu trailer ar official YouTube channel er nijeder publish kora free full movie chalay.

## TMDB build time e, token kokhono browser e jay na

```js
// scripts/build-movies.mjs
// The token is read from the environment or from a .env file in the project root. It never reaches the browser:
// everything the page needs is written to static JSON here.
```

- `TMDB_TOKEN` env var (ba GitHub Actions secret) shudhu Node script pore.
- Lomba token `Authorization: Bearer` hishebe jay; chhoto hole v3 `api_key` query parameter.
- `tmdb()` retry kore: **429** e `retry-after` porjonto opekkha; **5xx** e 4 bar porjonto back off; **401** e porishkar message diye thame; **404** e `null` return.
- Row gulo (Trending, Popular, In cinemas, Made in Bangladesh, Bollywood, Korean, genre …) `[id, title, subtitle, path, params, pages]` er ekta table. Notun row mane ek line.
- Ekta chhoto `pool(items, limit, fn)` shimito concurrency te request chalay, stream checker er eki idea.

## Channel er moto-i compact format

```js
// scripts/build-movies.mjs
// home.json:  { updated, genres: [name], items: [item], rows: [{ id, title, subtitle, kind, items: [index] }] }
//   item: [id, kind, title, year, image, rating, genreIndexes, lang]
// details/<n>.json: { "<m|t><id>": detail } with shard n = id % SHARDS, loaded when a title is opened.
```

- Row ekta `items` array er **index** rakhe, tai panch row e thaka ekta film ekbar-i lekha hoy.
- Detail (overview, cast, trailer, BD/IN/US/GB te kothay stream hoy) `id % 16` diye 16 shard e bhag, shudhu title khulle fetch hoy.
- Detail 6 din cache thake (`DETAIL_TTL_DAYS`), tai daily build TMDB ke shudhu notun title er kotha jiggesh kore.

## Kokhono khali na

```js
// scripts/build-movies.mjs
} catch (e) {
  console.warn(`TMDB failed: ${e.message}`);
  try {
    await rm(OUT, { recursive: true, force: true });
    await cp(LAST_GOOD, OUT, { recursive: true });
    restored = true;
```

Shofol puro build er por output `node_modules/.cache/torongo-movies/` e copy hoy. Porer bar TMDB down thakle khali page ship na kore oi copy firiye ana hoy. Token ekdom na thakle shudhu YouTube row lekha hoy.

## YouTube e free full movie

1. `scripts/youtube-movies.json` row onujayi official channel list kore (Bangla movie ar natok, Hindi, English, YouTube e Bangla OTT …).
2. `scripts/curate-youtube.mjs` (`YT_API_KEY` lage) YouTube Data API use kore: channel er uploads playlist → notun 100 ta video → shudhu public, embeddable, age-restricted na, live na, jotheshto lomba (channel proti `minMinutes`), ar trailer/song/clip er moto title na. Channel proti shorbochcho 80. Result `scripts/youtube-videos.json` hishebe commit hoy.
3. Protita build e `build-movies.mjs` YouTube er **oEmbed** endpoint diye protita video check kore (401/403/404 → embed hobe na) ar uttor ek shoptaho cache rakhe.
4. Shesh 14 diner video ekta **New on YouTube** row teo jay.

YouTube title elomelo ("X Full Movie | Hindi Dubbed | Actor"). `parseTitle()` koyekta regex diye film er name kon ongshe sheta khoje, ar koyekta video eki name share korle `serialTitle()` episode number jog kore.

Chhoto detail: YouTube item e (kind 3) tuple er `rating` slot e **publish er din** thake (1970 theke din). `src/lib/movies.ts` er `decode()` sheta abar `published` banay.

## Page

- Title khulle URL e `#m550` (movie) ba `#t1399` (series) `pushState` diye lekha hoy, tai Back chaple sheet bondho hoy ar link share kora jay.
- Sheet holo native `<dialog>`, `showModal()` diye khole (focus trap ar Esc free).
- "My list" ar where-to-watch region `localStorage` e. Default region India, karon TMDB te Bangladesh er streaming data nai.
- Ekta Bangladeshi OTT app row app gulor nijer site e link dey (Chorki, hoichoi, Binge …).
