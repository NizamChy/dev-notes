---
title: "Jonopriyo age: Wikidata score ar featured row"
summary: "Koyta Wikipedia bhashay channel niye lekha ache sheikhan theke popularity score, ekta rank formula, ar hate tune kora featured row (cartoon, Bollywood, Hollywood, Bangladesh, Bangla news)."
---

## Free popularity signal

Ei channel gulor view-count data nai. Tai `scripts/lib/popularity.mjs` Wikidata ke jiggesh kore protita channel niye koyta Wikipedia language edition e article ache ("sitelinks"). 40 bhashay je channel niye lekha, sheta shombhoboto 1 bhashar channel er cheye beshi porichito.

```js
// scripts/lib/popularity.mjs
// television channels (and their subclasses) with an official website
site: 'SELECT ?site ?links WHERE { ?item wdt:P31/wdt:P279* wd:Q2001305; wdt:P856 ?site; wikibase:sitelinks ?links. }',
```

Match duivabe hoy:

1. **Website domain diye** (`www.` bad diye). Koyekta channel eki website share korle (ekta network er sub-channel), score tader moddhe bhag hoy.
2. **Normalised name + country diye**. `norm()` lowercase kore, accent shoray ar `tv`, `hd`, `live` er moto shobdo bad dey, tai "Somoy TV HD" ar "Somoy" mile jay.

Wikidata te UK holo `GB`, iptv-org e `UK`, tai code map kore ney. Result `node_modules/.cache/torongo-wikidata.json` e cache thake; kono din Wikidata dhir hole ager score use hoy.

## Rank formula

```js
// scripts/build-data.mjs
const rank = (c) => c.pop * 10 + (c.ytOn ? 25 : 0) + (c.ytLive ? 5 : 0) + (c.logo ? 3 : 0) + Math.min(qualityRank(c.quality), 1080) / 540
  - (c.flags & 1 ? 8 : 0) - (c.flags & 2 ? 4 : 0);
list.sort((a, b) => rank(b) - rank(a) || a.num - b.num);
```

- Jonopriyo, YouTube e live, logo ache, quality beshi → upore.
- Geo-blocked (`flags & 1`) ba 24/7 na (`flags & 2`) → niche.
- **Channel number** ei sort er *age*, country + name order e deya hoy, tai popularity bodlaleo channel er number ("number type kore jump") eki thake.

## Featured row

`row()` list filter kore, kichu category ke beshi pochondo diye score kore, ar uporer N ta rakhe:

```js
// scripts/build-data.mjs
// The page opens on the first channel of the first row, so this row is the front door: cartoons in a language
// most visitors follow, in good quality, never geo-locked. The named ones win when they are on air.
const CARTOON_FIRST = ['EpicKids.in', 'KartoonChannel.us', 'TinyPop.uk', 'MrBeanAnimated.uk', 'MoonbugKids.uk'];
```

Row gulo: **Cartoons and animation** (English/Hindi/Bangla, ≥ 720p, geo-lock na, part-time na), **Bollywood** (IN + Hindi + entertainment), **Hollywood** (US + English + movies/series), **Bangladesh**, ar **Bangla news, live** (BD news ar name e "Bangla" ache emon YouTube channel).

Cartoon age keno: page prothom row er prothom channel nije theke chalay. Sheta emon hote hobe ja pray shob shomoy chole, shobar jonno thik, ar bhasha na bujhleo dekha jay.

## Prothom load e auto-skip

```tsx
// src/components/App.tsx
// While the page tunes in on its own, skip silently past channels that are off air.
const onFail = useCallback(() => {
  if (!userTuned.current && autoTries.current++ < 6) step(1);
}, [step]);
```

Shudhu jotokkhon user nije kichu bachheni, ar shorbochcho 6 bar, tai network kharap holeo ononto loop hoy na.
