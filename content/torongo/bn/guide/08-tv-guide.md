---
title: "TV guide: XMLTV stream করে পড়া, shard আর now/next"
summary: "epgshare01-এর gzip করা XMLTV stream হিসেবে parse হয়, নাম দিয়ে channel-এর সাথে মেলানো, 37 ঘণ্টার window-তে কাটা, আর channel id-এর hash দিয়ে 64 টা ছোট file-এ ভাগ।"
---

Player-এর নিচের "Now / Next" box আসে epgshare01-এর free XMLTV file থেকে।

## বড় file পুরোটা memory-তে না এনে পড়া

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

- Response body Node stream-এ বদলে `createGunzip()`-এর মধ্য দিয়ে pipe হয়, তারপর chunk by chunk পড়া হয়।
- একটা regex buffer-এ সম্পূর্ণ `<channel>` আর `<programme>` element খোঁজে; শেষ সম্পূর্ণ match-এর পরের অংশ (`cut`) পরের chunk-এর জন্য রাখা হয়।
- তাই অনেক বড় guide file-এও memory কম লাগে। কোনো XML library নেই।

সাতটা file পড়া হয়: `['IN1', 'IN4', 'US2', 'UK1', 'PLEX1', 'SG1', 'AE1']`, যেগুলো Torongo-র list-এর সাথে মেলে। একটা fail করলে `stats`-এ লেখা থাকে, বাকিগুলো চলতে থাকে।

## Guide channel আমাদের channel-এর সাথে মেলানো

Guide id দেখতে `Somechannel.in` এর মতো। Id country code দিয়ে শেষ হলে name **এবং** ঐ country দুটোই মিলতে হবে। না হলে name match তখনই নেওয়া হয় যখন ঐ নামে আমাদের ঠিক একটাই channel আছে (`loose?.size === 1`), যাতে এক channel-এ অন্যের schedule না বসে।

শুধু 1 ঘণ্টা আগে থেকে 36 ঘণ্টা পর পর্যন্ত programme রাখা হয়, title 64 character-এ কাটা হয়, আর সময় রাখা হয় **epoch থেকে minute** হিসেবে (millisecond-এর চেয়ে ছোট number)।

## Hash দিয়ে 64 shard

```js
// scripts/lib/epg.mjs
export function shardOf(id) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % SHARDS;
}
```

একই function `src/lib/channels.ts`-এ copy করা, তাই browser **কোনো index file ছাড়াই** বের করতে পারে কোন file-এ একটা channel-এর guide আছে। শুধু ঐ একটা ছোট file fetch হয়। `>>> 0` hash-কে unsigned 32-bit number রাখে।

Page প্রতিটা shard-এর *promise* একটা `Map`-এ cache করে, তাই একই shard-এর দুইটা channel একটা request share করে, আর fail হলে delete হয় যাতে আবার চেষ্টা করা যায়:

```tsx
// src/components/App.tsx
if (!shards.current.has(i)) shards.current.set(i, fetch(`${base}data/guide/${i}.json`).then((r) => r.json()));
let live = true;
shards.current.get(i)!.then((sh) => live && setProgrammes(sh[current.id])).catch(() => shards.current.delete(i));
return () => { live = false; };
```

`live` flag পুরনো response-কে নতুন channel-এর guide-এ লিখতে দেয় না।

## Now আর next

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

"Next" শুধু তখনই দেখায় যখন সেটা "now" শেষ হওয়ার 30 মিনিটের মধ্যে শুরু হয়, তাই data-তে ফাঁক থাকলে ভুল "next" দেখায় না। একটা `setInterval` প্রতি 30 s-এ `clock` update করে, তাতে progress bar এগোয় আর reload ছাড়াই programme বদলায়।

যে channel-এর guide আছে সে flag `8` পায়, তাই page শুধু তখনই shard fetch করে যখন তাতে কিছু আছে।
