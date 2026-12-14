---
title: "Where the channels come from: iptv-org and the static filter"
summary: "build-data.mjs pulls the open iptv-org database and keeps only streams a browser on an https page can play, minus paid, NSFW and closed channels."
---

All channel data starts from the open [iptv-org](https://github.com/iptv-org/iptv) project, which publishes its database as JSON files.

```js
// scripts/build-data.mjs
const API = 'https://iptv-org.github.io/api';

const [channels, streams, feeds, logos, countries, categories, blocklist] = await Promise.all(
  ['channels', 'streams', 'feeds', 'logos', 'countries', 'categories', 'blocklist'].map(get),
);
```

Seven files are fetched in parallel with `Promise.all`. Then lookup maps are built (`channelById`, a `blocked` Set, the main feed per channel, the first https logo per channel) so the next loop is O(1) per stream.

## Step 1: the static filter

Before any network check, each stream is dropped if it can never work or should not be shown:

```js
// scripts/build-data.mjs
if (!s.url.startsWith('https:')) { dropped.http++; continue; }
if (s.user_agent || s.referrer) { dropped.headers++; continue; }
if (c.is_nsfw || c.categories.includes('xxx')) { dropped.nsfw++; continue; }
if (c.closed || c.replaced_by) { dropped.closed++; continue; }
if (blocked.has(c.id)) { dropped.blocklist++; continue; }
if (nameRe.test(c.name) || c.owners.some((o) => ownerRe.test(o))) { dropped.paid++; continue; }
```

Why each rule:

- **https only**: the site is served over https; an `http:` stream is *mixed content* and the browser blocks it.
- **No custom headers**: some streams need a special `User-Agent` or `Referer`. A browser page can't set those, so they would never play.
- **NSFW, closed, replaced, blocklisted**: not shown.
- **Paid networks**: `scripts/exclude.json` lists owners (JioStar, Sky Group, beIN, DAZN …) and name patterns (`^HBO`, `^Zee `, `^Star (Plus|Gold|…)`). Torongo shows free, official streams only, even when a public link exists.

```json
// scripts/exclude.json
"_note": "Paid / subscription networks and sports-rights channels. Torongo shows free and official streams only, so these are dropped even when a public link exists."
```

Owner names are escaped with `escapeRe` before joining into one regex (they are literal text), while `names` are already regex patterns.

## Removal requests

The README says a broadcaster can open an issue; the channel is added to `exclude.json` and reported upstream. Because the data is rebuilt from scratch every day, one line in that file is enough.

The `dropped` counter object is printed at the end, so every build log shows how many streams each rule removed.
