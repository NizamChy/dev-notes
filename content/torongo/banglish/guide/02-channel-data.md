---
title: "Channel kothay theke ashe: iptv-org ar static filter"
summary: "build-data.mjs open iptv-org database tene ane, ar shudhu shei stream rakhe ja https page e browser chalate pare; paid, NSFW ar bondho channel bad."
---

Shob channel data shuru hoy open [iptv-org](https://github.com/iptv-org/iptv) project theke, jara tader database JSON file hishebe publish kore.

```js
// scripts/build-data.mjs
const API = 'https://iptv-org.github.io/api';

const [channels, streams, feeds, logos, countries, categories, blocklist] = await Promise.all(
  ['channels', 'streams', 'feeds', 'logos', 'countries', 'categories', 'blocklist'].map(get),
);
```

Shat ta file `Promise.all` diye ekshathe fetch hoy. Tarpor lookup map banano hoy (`channelById`, ekta `blocked` Set, protita channel er main feed, protita channel er prothom https logo), jate porer loop e protita stream O(1).

## Dhap 1: static filter

Kono network check er agei, je stream kokhono cholbe na ba dekhano uchit na, sheta bad:

```js
// scripts/build-data.mjs
if (!s.url.startsWith('https:')) { dropped.http++; continue; }
if (s.user_agent || s.referrer) { dropped.headers++; continue; }
if (c.is_nsfw || c.categories.includes('xxx')) { dropped.nsfw++; continue; }
if (c.closed || c.replaced_by) { dropped.closed++; continue; }
if (blocked.has(c.id)) { dropped.blocklist++; continue; }
if (nameRe.test(c.name) || c.owners.some((o) => ownerRe.test(o))) { dropped.paid++; continue; }
```

Protita rule keno:

- **Shudhu https**: site https e chole; `http:` stream holo *mixed content*, browser block kore.
- **Custom header na**: kichu stream e bishesh `User-Agent` ba `Referer` lage. Browser page egulo set korte pare na, tai cholbei na.
- **NSFW, closed, replaced, blocklist**: dekhano hoy na.
- **Paid network**: `scripts/exclude.json` e owner (JioStar, Sky Group, beIN, DAZN …) ar name pattern (`^HBO`, `^Zee `, `^Star (Plus|Gold|…)`) ache. Public link thakleo Torongo shudhu free, official stream dekhay.

```json
// scripts/exclude.json
"_note": "Paid / subscription networks and sports-rights channels. Torongo shows free and official streams only, so these are dropped even when a public link exists."
```

Owner name gulo regex e join korar age `escapeRe` diye escape hoy (egulo shadharon text), kintu `names` age thekei regex pattern.

## Removal request

README bole broadcaster ekta issue khulle channel ta `exclude.json` e jog hoy ar upstream e report hoy. Data protidin shunno theke notun banano hoy, tai oi file e ek line-i jotheshto.

Sheshe `dropped` counter object print hoy, tai protita build log e dekha jay kon rule kotogulo stream bad dilo.
