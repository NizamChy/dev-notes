---
title: "Chhoto JSON: tuple, bit flag ar dhape dhape load"
summary: "Channel object na, array hishebe lekha hoy, flag gulo ekta number e pack kora, ar browser age meta.json, puro list shudhu dorkar hole load kore."
---

## Object er bodole tuple

Hajar hajar channel × bar bar `"name":`, `"country":` er moto key, onek boro hoye jay. Tai protita channel ekta fixed-position array:

```js
// scripts/build-data.mjs
//   [num, id, name, country, categoryIndexes[], logo, streams[], quality, flags]
//   flags: 1 = geo-blocked somewhere, 2 = not on air 24/7, 4 = plays from YouTube, 8 = has a TV guide
const tuple = (c) => [c.num, c.id, c.name, c.country, c.cats.map((k) => catIndex.get(k)), c.logo, c.urls, c.quality, c.flags];
```

- **Category holo index**, `meta.categories` er bhitore, string na.
- **Flag holo bit**, ekta number e: `flags |= 1`, `flags |= 8`.

Browser tuple take abar typed object banay:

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

TypeScript er `Tuple` type (`[number, string, string, ...]`) client side e format ta document kore.

## Tin ta file, dorkar hole load

| File | Ki ache | Kokhon load |
| --- | --- | --- |
| `meta.json` | total, category, country, featured row (tuple hishebe), timezone map | Shathe shathe (`index.astro` e `<link rel="preload">` o) |
| `channels.json` | shob channel | User "Every channel" er kache scroll korle, search e focus dile, ba number type korle |
| `map.json` | prithibir SVG path | Map section er kache scroll korle |
| `guide/<n>.json` | 1/64 ongsho channel er TV guide | Guide ache emon channel chole |

```tsx
// src/components/App.tsx
// 1. The small file first: featured rows and the player need only meta.json (~12 KB).
...
// 2. The full list (~300 KB) only when someone browses, searches or types a channel number.
const io = new IntersectionObserver(([e]) => e.isIntersecting && setWantAll(true), { rootMargin: '400px 0px' });
```

(Ei size gulo code comment theke. Uncompressed obosthay shesh local build e `meta.json` ≈ 56 KB ar `channels.json` ≈ 1.2 MB chilo, tai dhape dhape load aro jorori.)

`rootMargin: '400px 0px'` section dekha jawar 400 px *agei* fetch shuru kore, tai user pouchhanor shomoy shadharonoto list toiri thake.

## Viewer er nijer desh diye shuru

Build iptv-org feed er protita timezone e kon desher channel shobcheye beshi, sheta gone:

```js
// scripts/build-data.mjs
const tz = Object.fromEntries(Object.entries(tzVotes).map(([z, v]) => [z, Object.entries(v).sort((a, b) => b[1] - a[1])[0][0]]));
```

Page browser er timezone pore filter e oi desh age theke select kore rakhe; geo-IP lookup nai, permission prompt nai:

```tsx
// src/components/App.tsx
const home = m.tz?.[Intl.DateTimeFormat().resolvedOptions().timeZone];
if (home && m.countries.some((c) => c.code === home)) setCountry(home);
```

## Save kora channel notun link pay

`localStorage` er favorite e purono stream URL thake. `channels.json` ashle id diye ajker copy boshiye deya hoy:

```ts
// src/lib/channels.ts
export function refresh(saved: Channel[], byId: Map<string, Channel>): Channel[] {
  return saved.map((c) => byId.get(c.id) ?? c);
}
```
