---
title: "প্রতিদিন হাজার হাজার stream-এর health check"
summary: "প্রতিটা playlist load হতে হবে, HLS হতে হবে, https-এ থাকতে হবে আর CORS দিতে হবে। 48 worker-এর pool, 12 s timeout, আর দ্রুত rebuild-এর জন্য cache।"
---

List-এ থাকা stream browser-এ না চললে কোনো লাভ নেই। তাই build প্রতিটা candidate playlist fetch করে, browser যেভাবে দেখত সেভাবে check করে।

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

প্রতিটা check কী থেকে বাঁচায়:

| Check | কেন |
| --- | --- |
| `Origin` header + `access-control-allow-origin` | hls.js XHR/fetch দিয়ে playlist আনে। CORS না থাকলে browser response নেয় না। |
| Redirect-এর পরেও `res.url` https | `http:`-এ redirect হলে mixed content হিসেবে block হবে। |
| Body-তে `#EXTM3U` | সত্যিই HLS playlist হতে হবে, HTML error page না। |
| `http://` দিয়ে শুরু কোনো line না | Master playlist plain http-এর variant playlist দেখাতে পারে। সেগুলো পরে fail করবে। |
| 403/451 + "Geo-blocked" label → `geo` | Dead না, শুধু region lock। রাখা হয়, কিন্তু rank কম আর "Region locked" tag। |
| `AbortSignal.timeout(12000)` | ঝুলে থাকা server build আটকাতে পারে না। |
| `res.body?.cancel()` | যে body ফেলে দেব সেটা download করি না। |

## ছোট একটা worker pool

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

`CONCURRENCY = 48` টা worker একটা index `i` share করে। JavaScript single-threaded, তাই `i++`-এ race হয় না। এতে একসাথে সর্বোচ্চ 48 টা connection খোলা থাকে; `Promise.all(allStreams.map(check))` করলে একসাথে হাজার হাজার request যেত।

## Quick mode

Result `node_modules/.cache/torongo-status.json`-এ save হয়। `npm run data:quick` (`--no-check`) সেগুলো আবার ব্যবহার করে, তাই local কাজ আর push build ~10 মিনিটের বদলে কয়েক সেকেন্ডে হয়। CI-তে এই file `actions/cache` দিয়ে run থেকে run-এ থাকে (section 11)।

## প্রতিটা channel-এর সেরা stream

```js
// scripts/build-data.mjs
live.sort((a, b) => (status.get(a) === 'geo') - (status.get(b) === 'geo') || qualityRank(b.quality) - qualityRank(a.quality));
...
urls: [...new Set(live.map((s) => s.url))].slice(0, 3),
```

আগে geo না এমন, তারপর সবচেয়ে বেশি quality। সর্বোচ্চ তিনটা URL রাখা হয়, যাতে player-এর fallback থাকে (section 7)।

> খেয়াল করার মতো: `ORIGIN` এখনো `https://nizamchy.github.io`, পুরনো address। বেশিরভাগ stream `*` দেয় তাই কাজ করে, কিন্তু যে stream শুধু একটা নির্দিষ্ট origin allow করে, সেটা পুরনো address দিয়ে বিচার হবে।
