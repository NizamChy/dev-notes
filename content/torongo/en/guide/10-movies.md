---
title: "Movies & series: a discovery page built from TMDB and YouTube"
summary: "No video hosting: TMDB rows and details fetched at build time, free full movies from official YouTube channels, a last-good fallback, and a twice-a-month curation job."
---

`/movies/` helps people decide what to watch. It plays only trailers and free full movies that official YouTube channels publish themselves.

## TMDB at build time, the token never reaches the browser

```js
// scripts/build-movies.mjs
// The token is read from the environment or from a .env file in the project root. It never reaches the browser:
// everything the page needs is written to static JSON here.
```

- The `TMDB_TOKEN` env var (or a GitHub Actions secret) is read only by the Node script.
- A long token is sent as `Authorization: Bearer`; a short one is a v3 `api_key` query parameter.
- `tmdb()` retries: on **429** it waits for `retry-after`; on **5xx** it backs off up to 4 times; on **401** it stops with a clear message; on **404** it returns `null`.
- Rows (Trending, Popular, In cinemas, Made in Bangladesh, Bollywood, Korean, genres …) are a table of `[id, title, subtitle, path, params, pages]`. Adding a row is one line.
- A small `pool(items, limit, fn)` runs requests with limited concurrency, the same idea as the stream checker.

## Same compact format as the channels

```js
// scripts/build-movies.mjs
// home.json:  { updated, genres: [name], items: [item], rows: [{ id, title, subtitle, kind, items: [index] }] }
//   item: [id, kind, title, year, image, rating, genreIndexes, lang]
// details/<n>.json: { "<m|t><id>": detail } with shard n = id % SHARDS, loaded when a title is opened.
```

- Rows store **indexes** into one `items` array, so a film in five rows is written once.
- Details (overview, cast, trailer, where to stream in BD/IN/US/GB) are split into 16 shards by `id % 16`, and fetched only when a title is opened.
- Details are cached for 6 days (`DETAIL_TTL_DAYS`), so a daily build only asks TMDB for new titles.

## Never go empty

```js
// scripts/build-movies.mjs
} catch (e) {
  console.warn(`TMDB failed: ${e.message}`);
  try {
    await rm(OUT, { recursive: true, force: true });
    await cp(LAST_GOOD, OUT, { recursive: true });
    restored = true;
```

After a full successful build, the output is copied to `node_modules/.cache/torongo-movies/`. If TMDB is down next time, that copy is restored instead of shipping an empty page. With no token at all, only the YouTube rows are written.

## Free full movies on YouTube

1. `scripts/youtube-movies.json` lists official channels (Bangla movies and natok, Hindi, English, Bangla OTT on YouTube …) by row.
2. `scripts/curate-youtube.mjs` (needs `YT_API_KEY`) uses the YouTube Data API: the channel's uploads playlist → newest 100 videos → keeps only public, embeddable, not age-restricted, not live, long enough (`minMinutes` per channel), and not titled like a trailer/song/clip. At most 80 per channel. The result is committed as `scripts/youtube-videos.json`.
3. On every build, `build-movies.mjs` checks each video with YouTube's **oEmbed** endpoint (401/403/404 → can't embed) and caches the answer for a week.
4. Videos from the last 14 days also go into a **New on YouTube** row.

YouTube titles are messy ("X Full Movie | Hindi Dubbed | Actor"). `parseTitle()` uses a set of regexes to find the part that names the film, and `serialTitle()` adds the episode number when several videos share one name.

A small detail: for YouTube items (kind 3) the tuple's `rating` slot holds the **publish day** (days since 1970). `decode()` in `src/lib/movies.ts` turns it back into `published`.

## The page

- Opening a title writes `#m550` (movie) or `#t1399` (series) to the URL with `pushState`, so Back closes the sheet and the link can be shared.
- The sheet is a native `<dialog>` opened with `showModal()` (focus trap and Esc for free).
- "My list" and the chosen where-to-watch region are in `localStorage`. India is the default region because TMDB has no streaming data for Bangladesh.
- A Bangladeshi OTT apps row links out to the apps' own sites (Chorki, hoichoi, Binge …).
