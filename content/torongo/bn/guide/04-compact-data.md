---
title: "ছোট JSON: tuple, bit flag আর ধাপে ধাপে load"
summary: "Channel object না, array হিসেবে লেখা হয়, flag গুলো একটা number-এ pack করা, আর browser আগে meta.json, পুরো list শুধু দরকার হলে load করে।"
---

## Object-এর বদলে tuple

হাজার হাজার channel × বারবার `"name":`, `"country":` এর মতো key, অনেক বড় হয়ে যায়। তাই প্রতিটা channel একটা fixed-position array:

```js
// scripts/build-data.mjs
//   [num, id, name, country, categoryIndexes[], logo, streams[], quality, flags]
//   flags: 1 = geo-blocked somewhere, 2 = not on air 24/7, 4 = plays from YouTube, 8 = has a TV guide
const tuple = (c) => [c.num, c.id, c.name, c.country, c.cats.map((k) => catIndex.get(k)), c.logo, c.urls, c.quality, c.flags];
```

- **Category হলো index**, `meta.categories`-এর ভেতরে, string না।
- **Flag হলো bit**, একটা number-এ: `flags |= 1`, `flags |= 8`।

Browser tuple টাকে আবার typed object বানায়:

```ts
// src/lib/channels.ts
export function decode(t: Tuple, catIds: string[]): Channel {
  const [num, id, name, country, cats, logo, urls, quality, flags] = t;
  return {
    num, id, name, country, cats: cats.map((i) => catIds[i]), logo, urls, quality,
    geo: !!(flags & 1), part: !!(flags & 2), yt: !!(flags & 4), guide: !!(flags & 8),
  };
}
```

TypeScript-এর `Tuple` type (`[number, string, string, ...]`) client side-এ format টা document করে।

## তিনটা file, দরকার হলে load

| File | কী আছে | কখন load |
| --- | --- | --- |
| `meta.json` | total, category, country, featured row (tuple হিসেবে), timezone map | সাথে সাথে (`index.astro`-এ `<link rel="preload">`-ও) |
| `channels.json` | সব channel | User "Every channel"-এর কাছে scroll করলে, search-এ focus দিলে, বা number type করলে |
| `map.json` | পৃথিবীর SVG path | Map section-এর কাছে scroll করলে |
| `guide/<n>.json` | 1/64 অংশ channel-এর TV guide | Guide আছে এমন channel চললে |

```tsx
// src/components/App.tsx
// 1. The small file first: featured rows and the player need only meta.json (~12 KB).
...
// 2. The full list (~300 KB) only when someone browses, searches or types a channel number.
const io = new IntersectionObserver(([e]) => e.isIntersecting && setWantAll(true), { rootMargin: '400px 0px' });
```

(এই size গুলো code comment থেকে। Uncompressed অবস্থায় শেষ local build-এ `meta.json` ≈ 56 KB আর `channels.json` ≈ 1.2 MB ছিল, তাই ধাপে ধাপে load আরো জরুরি।)

`rootMargin: '400px 0px'` section দেখা যাওয়ার 400 px *আগেই* fetch শুরু করে, তাই user পৌঁছানোর সময় সাধারণত list তৈরি থাকে।

## Viewer-এর নিজের দেশ দিয়ে শুরু

Build iptv-org feed-এর প্রতিটা timezone-এ কোন দেশের channel সবচেয়ে বেশি, সেটা গোনে:

```js
// scripts/build-data.mjs
const tz = Object.fromEntries(Object.entries(tzVotes).map(([z, v]) => [z, Object.entries(v).sort((a, b) => b[1] - a[1])[0][0]]));
```

Page browser-এর timezone পড়ে filter-এ ঐ দেশ আগে থেকে select করে রাখে; geo-IP lookup নেই, permission prompt নেই:

```tsx
// src/components/App.tsx
const home = m.tz?.[Intl.DateTimeFormat().resolvedOptions().timeZone];
if (home && m.countries.some((c) => c.code === home)) setCountry(home);
```

## Save করা channel নতুন link পায়

`localStorage`-এর favorite-এ পুরনো stream URL থাকে। `channels.json` এলে id দিয়ে আজকের copy বসিয়ে দেওয়া হয়:

```ts
// src/lib/channels.ts
export function refresh(saved: Channel[], byId: Map<string, Channel>): Channel[] {
  return saved.map((c) => byId.get(c.id) ?? c);
}
```
