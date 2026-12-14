---
title: "Protidin hajar hajar stream er health check"
summary: "Protita playlist load hote hobe, HLS hote hobe, https e thakte hobe ar CORS dite hobe. 48 worker er pool, 12 s timeout, ar druto rebuild er jonno cache."
---

List e thaka stream browser e na chole kono labh nai. Tai build protita candidate playlist fetch kore, browser jevabe dekhto shevabe check kore.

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

Protita check ki theke bachay:

| Check | Keno |
| --- | --- |
| `Origin` header + `access-control-allow-origin` | hls.js XHR/fetch diye playlist ane. CORS na thakle browser response ney na. |
| Redirect er poreo `res.url` https | `http:` e redirect hole mixed content hishebe block hobe. |
| Body te `#EXTM3U` | Shotti HLS playlist hote hobe, HTML error page na. |
| `http://` diye shuru kono line na | Master playlist plain http er variant playlist dekhate pare. Segulo pore fail korbe. |
| 403/451 + "Geo-blocked" label → `geo` | Dead na, shudhu region lock. Rakha hoy, kintu rank kom ar "Region locked" tag. |
| `AbortSignal.timeout(12000)` | Jhule thaka server build atkate pare na. |
| `res.body?.cancel()` | Je body fele debo sheta download kori na. |

## Chhoto ekta worker pool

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

`CONCURRENCY = 48` ta worker ekta index `i` share kore. JavaScript single-threaded, tai `i++` e race hoy na. Ete ekshathe shorbochcho 48 ta connection khola thake; `Promise.all(allStreams.map(check))` korle ekshathe hajar hajar request jeto.

## Quick mode

Result `node_modules/.cache/torongo-status.json` e save hoy. `npm run data:quick` (`--no-check`) segulo abar use kore, tai local kaj ar push build ~10 minute er bodole koyek second e hoy. CI te ei file `actions/cache` diye run theke run e thake (section 11).

## Protita channel er shera stream

```js
// scripts/build-data.mjs
live.sort((a, b) => (status.get(a) === 'geo') - (status.get(b) === 'geo') || qualityRank(b.quality) - qualityRank(a.quality));
...
urls: [...new Set(live.map((s) => s.url))].slice(0, 3),
```

Age geo na emon, tarpor shobcheye beshi quality. Shorbochcho tin ta URL rakha hoy, jate player er fallback thake (section 7).

> Kheyal korar moto: `ORIGIN` ekhono `https://nizamchy.github.io`, purono address. Beshirbhag stream `*` dey tai kaj kore, kintu je stream shudhu ekta nirdishto origin allow kore, sheta purono address diye bichar hobe.
