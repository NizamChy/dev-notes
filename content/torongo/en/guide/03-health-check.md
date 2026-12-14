---
title: "Health-checking thousands of streams every day"
summary: "Each playlist must load, be HLS, stay on https and allow CORS. A 48-worker pool, a 12 s timeout, and a cache for quick rebuilds."
---

A listed stream is useless if it doesn't play in the browser. So the build fetches every candidate playlist and checks it the way the browser would.

```js
// scripts/build-data.mjs
async function check(s) {
  try {
    const res = await fetch(s.url, {
      headers: { Origin: ORIGIN, 'User-Agent': 'Mozilla/5.0 (Torongo stream check)' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: 'follow',
    });
    const acao = res.headers.get('access-control-allow-origin');
    const cors = acao === '*' || acao === ORIGIN;
    if ((res.status === 403 || res.status === 451) && s.labels.includes('Geo-blocked')) {
      res.body?.cancel();
      return 'geo';
    }
    if (!res.ok || !cors || !res.url.startsWith('https:')) { res.body?.cancel(); return 'dead'; }
    const text = (await res.text()).slice(0, 20000);
    if (!text.includes('#EXTM3U')) return 'dead';
    if (/^http:\/\//m.test(text)) return 'dead'; // variants on plain http get blocked as mixed content
    return 'ok';
  } catch {
    return 'dead';
  }
}
```

What each check protects against:

| Check | Why |
| --- | --- |
| `Origin` header + `access-control-allow-origin` | hls.js fetches the playlist with XHR/fetch. Without CORS the browser refuses the response. |
| `res.url` still https after redirects | A redirect to `http:` would be blocked as mixed content. |
| Body contains `#EXTM3U` | It must really be an HLS playlist, not an HTML error page. |
| No line starting with `http://` | A master playlist can point to variant playlists on plain http. Those would fail later. |
| 403/451 + "Geo-blocked" label → `geo` | Not dead, just region locked. Kept, but ranked lower and tagged "Region locked". |
| `AbortSignal.timeout(12000)` | A hanging server can't stall the build. |
| `res.body?.cancel()` | Don't download a body we will ignore. |

## A small worker pool

```js
// scripts/build-data.mjs
let i = 0, done = 0;
async function worker() {
  while (i < allStreams.length) {
    const s = allStreams[i++];
    status.set(s, await check(s));
    ...
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
```

`CONCURRENCY = 48` workers share one index `i`. Because JavaScript is single-threaded, `i++` can't race. This caps open connections at 48 instead of firing thousands of requests at once (`Promise.all(allStreams.map(check))` would).

## Quick mode

Results are saved to `node_modules/.cache/torongo-status.json`. `npm run data:quick` (`--no-check`) reuses them, so local work and push builds take seconds instead of ~10 minutes. In CI this file is kept between runs with `actions/cache` (section 11).

## Picking the best stream per channel

```js
// scripts/build-data.mjs
live.sort((a, b) => (status.get(a) === 'geo') - (status.get(b) === 'geo') || qualityRank(b.quality) - qualityRank(a.quality));
...
urls: [...new Set(live.map((s) => s.url))].slice(0, 3),
```

Not-geo first, then highest quality. Up to three URLs are kept, so the player has fallbacks (section 7).

> Something to notice: `ORIGIN` is still `https://nizamchy.github.io`, the old address. Most streams answer `*`, so it works, but a stream that allows only one exact origin would be judged against the old one.
