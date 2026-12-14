---
title: "Small JSON: tuples, bit flags and loading in stages"
summary: "Channels are written as arrays, not objects, flags are packed into one number, and the browser loads meta.json first and the full list only when needed."
---

## Tuples instead of objects

Thousands of channels × repeated keys like `"name":`, `"country":` add up. So each channel is a fixed-position array:

```js
// scripts/build-data.mjs
//   [num, id, name, country, categoryIndexes[], logo, streams[], quality, flags]
//   flags: 1 = geo-blocked somewhere, 2 = not on air 24/7, 4 = plays from YouTube, 8 = has a TV guide
const tuple = (c) => [c.num, c.id, c.name, c.country, c.cats.map((k) => catIndex.get(k)), c.logo, c.urls, c.quality, c.flags];
```

- **Categories are indexes** into `meta.categories`, not strings.
- **Flags are bits** in one number: `flags |= 1`, `flags |= 8`.

The browser turns a tuple back into a typed object:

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

The `Tuple` type in TypeScript (`[number, string, string, ...]`) documents the format on the client side.

## Three files, loaded when needed

| File | Holds | Loaded |
| --- | --- | --- |
| `meta.json` | totals, categories, countries, the featured rows (as tuples), timezone map | At once (also `<link rel="preload">` in `index.astro`) |
| `channels.json` | every channel | When the user scrolls near "Every channel", focuses search, or types a number |
| `map.json` | SVG paths of the world | When the map section is scrolled near |
| `guide/<n>.json` | TV guide for 1/64 of channels | When a channel with a guide is playing |

```tsx
// src/components/App.tsx
// 1. The small file first: featured rows and the player need only meta.json (~12 KB).
...
// 2. The full list (~300 KB) only when someone browses, searches or types a channel number.
const io = new IntersectionObserver(([e]) => e.isIntersecting && setWantAll(true), { rootMargin: '400px 0px' });
```

(Those sizes are from the code comments. Uncompressed, the last local build had `meta.json` ≈ 56 KB and `channels.json` ≈ 1.2 MB, so staging matters even more.)

`rootMargin: '400px 0px'` starts the fetch 400 px *before* the section is visible, so the list is usually ready when the user arrives.

## Open on the viewer's country

The build counts, for every timezone in the iptv-org feeds, which country has the most channels:

```js
// scripts/build-data.mjs
const tz = Object.fromEntries(Object.entries(tzVotes).map(([z, v]) => [z, Object.entries(v).sort((a, b) => b[1] - a[1])[0][0]]));
```

The page reads the browser's timezone and preselects that country in the filter, with no geo-IP lookup and no permission prompt:

```tsx
// src/components/App.tsx
const home = m.tz?.[Intl.DateTimeFormat().resolvedOptions().timeZone];
if (home && m.countries.some((c) => c.code === home)) setCountry(home);
```

## Saved channels get fresh links

Favorites in `localStorage` hold old stream URLs. When `channels.json` arrives, they are swapped for today's copy by id:

```ts
// src/lib/channels.ts
export function refresh(saved: Channel[], byId: Map<string, Channel>): Channel[] {
  return saved.map((c) => byId.get(c.id) ?? c);
}
```
