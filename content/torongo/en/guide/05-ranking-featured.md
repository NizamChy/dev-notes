---
title: "Most popular first: Wikidata scores and the featured rows"
summary: "A popularity score from how many Wikipedia languages cover a channel, a rank formula, and hand-tuned featured rows (cartoons, Bollywood, Hollywood, Bangladesh, Bangla news)."
---

## A popularity signal for free

There is no view-count data for these channels. Instead, `scripts/lib/popularity.mjs` asks Wikidata how many Wikipedia language editions have an article about each channel ("sitelinks"). A channel covered in 40 languages is probably better known than one covered in 1.

```js
// scripts/lib/popularity.mjs
// television channels (and their subclasses) with an official website
site: 'SELECT ?site ?links WHERE { ?item wdt:P31/wdt:P279* wd:Q2001305; wdt:P856 ?site; wikibase:sitelinks ?links. }',
```

Matching is done two ways:

1. **By website domain** (`www.` stripped). If several channels share one website (a network's sub-channels), the score is split between them.
2. **By normalised name + country**. `norm()` lowercases, strips accents and drops words like `tv`, `hd`, `live`, so "Somoy TV HD" and "Somoy" match.

The UK is `GB` in Wikidata but `UK` in iptv-org, so the code maps it. Results are cached in `node_modules/.cache/torongo-wikidata.json`; if Wikidata is slow on a given day, the last scores are used.

## The rank formula

```js
// scripts/build-data.mjs
const rank = (c) => c.pop * 10 + (c.ytOn ? 25 : 0) + (c.ytLive ? 5 : 0) + (c.logo ? 3 : 0) + Math.min(qualityRank(c.quality), 1080) / 540
  - (c.flags & 1 ? 8 : 0) - (c.flags & 2 ? 4 : 0);
list.sort((a, b) => rank(b) - rank(a) || a.num - b.num);
```

- Popular, live on YouTube, with a logo, higher quality → up.
- Geo-blocked (`flags & 1`) or not 24/7 (`flags & 2`) → down.
- **Channel numbers** are assigned *before* this sort, in country + name order, so a channel's number (used for "type a number to jump") stays stable even when popularity changes.

## Featured rows

`row()` filters the list, scores it with a preference for certain categories, and keeps the top N:

```js
// scripts/build-data.mjs
// The page opens on the first channel of the first row, so this row is the front door: cartoons in a language
// most visitors follow, in good quality, never geo-locked. The named ones win when they are on air.
const CARTOON_FIRST = ['EpicKids.in', 'KartoonChannel.us', 'TinyPop.uk', 'MrBeanAnimated.uk', 'MoonbugKids.uk'];
```

The rows are: **Cartoons and animation** (English/Hindi/Bangla, ≥ 720p, not geo-locked, not part-time), **Bollywood** (IN + Hindi + entertainment), **Hollywood** (US + English + movies/series), **Bangladesh**, and **Bangla news, live** (BD news plus YouTube channels with "Bangla" in the name).

Why cartoons first: the page auto-plays the first channel of the first row. It must be a channel that almost always works, is safe for everyone, and is understandable without the language.

## Auto-skip on first load

```tsx
// src/components/App.tsx
// While the page tunes in on its own, skip silently past channels that are off air.
const onFail = useCallback(() => {
  if (!userTuned.current && autoTries.current++ < 6) step(1);
}, [step]);
```

Only while the user hasn't picked anything, and at most 6 tries, so a broken network can't loop forever.
