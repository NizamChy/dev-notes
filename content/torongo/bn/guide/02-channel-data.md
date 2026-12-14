---
title: "Channel কোথা থেকে আসে: iptv-org আর static filter"
summary: "build-data.mjs open iptv-org database টেনে আনে, আর শুধু সেই stream রাখে যা https page-এ browser চালাতে পারে; paid, NSFW আর বন্ধ channel বাদ।"
---

সব channel data শুরু হয় open [iptv-org](https://github.com/iptv-org/iptv) project থেকে, যারা তাদের database JSON file হিসেবে publish করে।

```js
// scripts/build-data.mjs
const API = 'https://iptv-org.github.io/api';

const [channels, streams, feeds, logos, countries, categories, blocklist] = await Promise.all(
  ['channels', 'streams', 'feeds', 'logos', 'countries', 'categories', 'blocklist'].map(get),
);
```

সাতটা file `Promise.all` দিয়ে একসাথে fetch হয়। তারপর lookup map বানানো হয় (`channelById`, একটা `blocked` Set, প্রতিটা channel-এর main feed, প্রতিটা channel-এর প্রথম https logo), যাতে পরের loop-এ প্রতিটা stream O(1)।

## ধাপ 1: static filter

কোনো network check-এর আগেই, যে stream কখনো চলবে না বা দেখানো উচিত না, সেটা বাদ:

```js
// scripts/build-data.mjs
if (!s.url.startsWith('https:')) { dropped.http++; continue; }
if (s.user_agent || s.referrer) { dropped.headers++; continue; }
if (c.is_nsfw || c.categories.includes('xxx')) { dropped.nsfw++; continue; }
if (c.closed || c.replaced_by) { dropped.closed++; continue; }
if (blocked.has(c.id)) { dropped.blocklist++; continue; }
if (nameRe.test(c.name) || c.owners.some((o) => ownerRe.test(o))) { dropped.paid++; continue; }
```

প্রতিটা rule কেন:

- **শুধু https**: site https-এ চলে; `http:` stream হলো *mixed content*, browser block করে।
- **Custom header না**: কিছু stream-এর বিশেষ `User-Agent` বা `Referer` লাগে। Browser page সেগুলো set করতে পারে না, তাই চলবেই না।
- **NSFW, closed, replaced, blocklist**: দেখানো হয় না।
- **Paid network**: `scripts/exclude.json`-এ owner (JioStar, Sky Group, beIN, DAZN …) আর name pattern (`^HBO`, `^Zee `, `^Star (Plus|Gold|…)`) আছে। Public link থাকলেও Torongo শুধু free, official stream দেখায়।

```json
// scripts/exclude.json
"_note": "Paid / subscription networks and sports-rights channels. Torongo shows free and official streams only, so these are dropped even when a public link exists."
```

Owner name গুলো regex-এ join করার আগে `escapeRe` দিয়ে escape হয় (এগুলো সাধারণ text), কিন্তু `names` আগে থেকেই regex pattern।

## Removal request

README বলে broadcaster একটা issue খুললে channel টা `exclude.json`-এ যোগ হয় আর upstream-এ report হয়। Data প্রতিদিন শূন্য থেকে নতুন বানানো হয়, তাই ঐ file-এ এক লাইনই যথেষ্ট।

শেষে `dropped` counter object print হয়, তাই প্রতিটা build log-এ দেখা যায় কোন rule কতগুলো stream বাদ দিল।
