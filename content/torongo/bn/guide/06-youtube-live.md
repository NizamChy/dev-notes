---
title: "YouTube live channel: HLS link ছাড়া Bangla news"
summary: "Official broadcaster-দের YouTube live stream youtube.json-এ list করা, build time-এ খোঁজা, yt:<channelId> হিসেবে রাখা, আর YouTube-এর নিজের embed দিয়ে চালানো।"
---

বেশিরভাগ বাংলাদেশি news channel-এর public HLS link নেই, কিন্তু তারা official YouTube channel-এ 24/7 stream করে। `scripts/youtube.json` handle দিয়ে তাদের list করে:

```json
// scripts/youtube.json
{ "handle": "somoynews360", "name": "Somoy TV", "country": "BD", "cats": ["news"] },
{ "handle": "JamunaTVbd", "name": "Jamuna TV", "country": "BD", "cats": ["news"] },
```

## Build time: channel id খোঁজা (API key ছাড়া)

`scripts/lib/youtube.mjs` public channel page আর তার `/live` page load করে HTML থেকে value পড়ে:

```js
// scripts/lib/youtube.mjs
const home = await page(`https://www.youtube.com/@${handle}`);
const channelId = /<meta itemprop="identifier" content="(UC[\w-]{22})"/.exec(home)?.[1]
  ?? /"externalId":"(UC[\w-]{22})"/.exec(home)?.[1];
...
const live = await page(`https://www.youtube.com/@${handle}/live`);
const isLive = live.includes('"isLiveNow":true');
```

Comment-এ দুইটা design decision লেখা আছে:

- **Video id না, channel id দিয়ে embed।** Live stream প্রতিবার restart হলে নতুন video id পায়। `live_stream?channel=UC…` embed সবসময় channel-এর এখনকার live stream follow করে, আর কিছু না চললে YouTube নিজের "offline" notice দেখায়।
- **"Live কিনা" শুধু order ঠিক করে।** Datacenter IP থেকে YouTube প্রায়ই `/live` marker ছাড়া দেয়, তাই marker না থাকা মানে channel বন্ধ, এটা প্রমাণ হয় না। Live গুলো আগে যায়; এর জন্য কাউকে বাদ দেওয়া হয় না।

Result `node_modules/.cache/torongo-youtube.json`-এ cache হয়। YouTube lookup refuse করলে গতকালের channel id ব্যবহার হয়।

## List-এ merge

```js
// scripts/build-data.mjs
const url = `yt:${y.channelId}`; // the channel's live embed follows it when a stream restarts with a new video id
if (same) { same.urls.push(url); same.ytLive = true; same.ytOn = y.live; continue; }
list.push({
  id: `YT.${y.handle}`, name: y.name, ... urls: [url], quality: '', flags: 4, ytLive: true, ytOn: y.live,
});
```

- iptv-org-এ একই channel আগে থেকে থাকলে (একই country, normalised name), YouTube link তার HLS link-গুলোর পরে **fallback হিসেবে যোগ** হয়।
- না থাকলে flag `4` ("plays from YouTube") সহ নতুন channel হয়।

## Run time: `<video>`-এর বদলে iframe

```tsx
// src/components/App.tsx
const path = /^UC[\w-]{22}$/.test(yt) ? `live_stream?channel=${yt}&` : `${yt}?`;
return `https://www.youtube-nocookie.com/embed/${path}autoplay=1&mute=${muted ? 1 : 0}&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
```

- `youtube-nocookie.com`: privacy-enhanced embed domain।
- `enablejsapi=1`: page iframe control করতে পারে। Mute বদলালে `postMessage` পাঠানো হয়, player reload হয় না:

```tsx
// src/components/App.tsx
ytFrame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: muted ? 'mute' : 'unMute', args: [] }), '*');
```

- `ytSrc` শুধু `[yt]`-এর উপর memoised, তাই mute toggle করলে URL আবার বানানো হয় না (বানালে video restart হতো)।

YouTube channel-এ hover preview আর picture-in-picture নেই: এগুলোর জন্য page-এর নিজের control-এ একটা `<video>` element লাগে।
