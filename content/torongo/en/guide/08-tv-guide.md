---
title: "TV guide: streaming XMLTV, sharding and now/next"
summary: "Gzipped XMLTV from epgshare01 is parsed as a stream, matched to channels by name, cut to a 37-hour window, and split into 64 small files by a hash of the channel id."
---

The "Now / Next" box under the player comes from the free XMLTV files at epgshare01.

## Reading big files without loading them whole

```js
// scripts/lib/epg.mjs
const res = await fetch(`${SOURCE}${name}.xml.gz`, { signal: AbortSignal.timeout(120000) });
const text = Readable.fromWeb(res.body).pipe(createGunzip());
text.setEncoding('utf8');
let buf = '';
for await (const chunk of text) {
  buf += chunk;
  ...
  buf = buf.slice(cut);
}
```

- The response body is turned into a Node stream, piped through `createGunzip()`, and read chunk by chunk.
- A regex finds complete `<channel>` and `<programme>` elements in the buffer; what's after the last complete match (`cut`) is kept for the next chunk.
- So memory stays small even for very large guide files. No XML library is used.

Seven files are read: `['IN1', 'IN4', 'US2', 'UK1', 'PLEX1', 'SG1', 'AE1']`, the ones that overlap with Torongo's list. If one fails, it is recorded in `stats` and the others continue.

## Matching guide channels to ours

Guide ids look like `Somechannel.in`. If the id ends in a country code, the match must be name **and** that country. Otherwise a name match is accepted only if exactly one of our channels has that name (`loose?.size === 1`), to avoid giving a channel someone else's schedule.

Only programmes from 1 hour ago to 36 hours ahead are kept, titles are cut to 64 characters, and times are stored as **minutes since the epoch** (smaller numbers than milliseconds).

## 64 shards by hash

```js
// scripts/lib/epg.mjs
export function shardOf(id) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % SHARDS;
}
```

The same function is copied into `src/lib/channels.ts`, so the browser can work out which file holds a channel's guide **without an index file**. Only that one small file is fetched. `>>> 0` keeps the hash an unsigned 32-bit number.

The page caches each shard's *promise* in a `Map`, so two channels in the same shard share one request, and a failed fetch is deleted so it can be retried:

```tsx
// src/components/App.tsx
if (!shards.current.has(i)) shards.current.set(i, fetch(`${base}data/guide/${i}.json`).then((r) => r.json()));
let live = true;
shards.current.get(i)!.then((sh) => live && setProgrammes(sh[current.id])).catch(() => shards.current.delete(i));
return () => { live = false; };
```

The `live` flag stops an old response from writing into a newer channel's guide.

## Now and next

```ts
// src/lib/channels.ts
export function nowNext(list: Programme[] | undefined, at = Date.now()) {
  if (!list) return null;
  const m = at / 60000;
  const i = list.findIndex((p) => p[0] <= m && m < p[1]);
  if (i < 0) return null;
  return { now: list[i], next: list[i + 1] && list[i + 1][0] - list[i][1] < 30 ? list[i + 1] : undefined };
}
```

"Next" is shown only if it starts within 30 minutes of "now" ending, so a gap in the data doesn't show a wrong "next". A `setInterval` updates `clock` every 30 s, which moves the progress bar and switches programmes without a reload.

Channels that have a guide get flag `8`, so the page only fetches a shard when there is something in it.
