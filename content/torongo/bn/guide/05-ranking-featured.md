---
title: "জনপ্রিয় আগে: Wikidata score আর featured row"
summary: "কয়টা Wikipedia ভাষায় channel নিয়ে লেখা আছে সেখান থেকে popularity score, একটা rank formula, আর হাতে tune করা featured row (cartoon, Bollywood, Hollywood, Bangladesh, Bangla news)।"
---

## Free popularity signal

এই channel গুলোর view-count data নেই। তাই `scripts/lib/popularity.mjs` Wikidata-কে জিজ্ঞেস করে প্রতিটা channel নিয়ে কয়টা Wikipedia language edition-এ article আছে ("sitelinks")। 40 ভাষায় যে channel নিয়ে লেখা, সেটা সম্ভবত 1 ভাষার channel-এর চেয়ে বেশি পরিচিত।

```js
// scripts/lib/popularity.mjs
// television channels (and their subclasses) with an official website
site: 'SELECT ?site ?links WHERE { ?item wdt:P31/wdt:P279* wd:Q2001305; wdt:P856 ?site; wikibase:sitelinks ?links. }',
```

Match দুইভাবে হয়:

1. **Website domain দিয়ে** (`www.` বাদ দিয়ে)। কয়েকটা channel একই website share করলে (একটা network-এর sub-channel), score তাদের মধ্যে ভাগ হয়।
2. **Normalised name + country দিয়ে**। `norm()` lowercase করে, accent সরায় আর `tv`, `hd`, `live` এর মতো শব্দ বাদ দেয়, তাই "Somoy TV HD" আর "Somoy" মিলে যায়।

Wikidata-তে UK হলো `GB`, iptv-org-এ `UK`, তাই code map করে নেয়। Result `node_modules/.cache/torongo-wikidata.json`-এ cache থাকে; কোনো দিন Wikidata ধীর হলে আগের score ব্যবহার হয়।

## Rank formula

```js
// scripts/build-data.mjs
const rank = (c) => c.pop * 10 + (c.ytOn ? 25 : 0) + (c.ytLive ? 5 : 0) + (c.logo ? 3 : 0) + Math.min(qualityRank(c.quality), 1080) / 540
  - (c.flags & 1 ? 8 : 0) - (c.flags & 2 ? 4 : 0);
list.sort((a, b) => rank(b) - rank(a) || a.num - b.num);
```

- জনপ্রিয়, YouTube-এ live, logo আছে, quality বেশি → উপরে।
- Geo-blocked (`flags & 1`) বা 24/7 না (`flags & 2`) → নিচে।
- **Channel number** এই sort-এর *আগে*, country + name order-এ দেওয়া হয়, তাই popularity বদলালেও channel-এর number ("number type করে jump") একই থাকে।

## Featured row

`row()` list filter করে, কিছু category-কে বেশি পছন্দ দিয়ে score করে, আর উপরের N টা রাখে:

```js
// scripts/build-data.mjs
// The page opens on the first channel of the first row, so this row is the front door: cartoons in a language
// most visitors follow, in good quality, never geo-locked. The named ones win when they are on air.
const CARTOON_FIRST = ['EpicKids.in', 'KartoonChannel.us', 'TinyPop.uk', 'MrBeanAnimated.uk', 'MoonbugKids.uk'];
```

Row গুলো: **Cartoons and animation** (English/Hindi/Bangla, ≥ 720p, geo-lock না, part-time না), **Bollywood** (IN + Hindi + entertainment), **Hollywood** (US + English + movies/series), **Bangladesh**, আর **Bangla news, live** (BD news আর নামে "Bangla" আছে এমন YouTube channel)।

Cartoon আগে কেন: page প্রথম row-এর প্রথম channel নিজে থেকে চালায়। সেটা এমন হতে হবে যা প্রায় সবসময় চলে, সবার জন্য ঠিক, আর ভাষা না বুঝলেও দেখা যায়।

## প্রথম load-এ auto-skip

```tsx
// src/components/App.tsx
// While the page tunes in on its own, skip silently past channels that are off air.
const onFail = useCallback(() => {
  if (!userTuned.current && autoTries.current++ < 6) step(1);
}, [step]);
```

শুধু যতক্ষণ user নিজে কিছু বাছেনি, আর সর্বোচ্চ 6 বার, তাই network খারাপ হলেও অনন্ত loop হয় না।
