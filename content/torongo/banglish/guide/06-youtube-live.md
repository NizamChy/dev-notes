---
title: "YouTube live channel: HLS link chara Bangla news"
summary: "Official broadcaster der YouTube live stream youtube.json e list kora, build time e khoja, yt:<channelId> hishebe rakha, ar YouTube er nijer embed diye chalano."
---

Beshirbhag Bangladeshi news channel er public HLS link nai, kintu tara official YouTube channel e 24/7 stream kore. `scripts/youtube.json` handle diye tader list kore:

```json
// scripts/youtube.json
{ "handle": "somoynews360", "name": "Somoy TV", "country": "BD", "cats": ["news"] },
{ "handle": "JamunaTVbd", "name": "Jamuna TV", "country": "BD", "cats": ["news"] },
```

## Build time: channel id khoja (API key chara)

`scripts/lib/youtube.mjs` public channel page ar tar `/live` page load kore HTML theke value pore:

```js
// scripts/lib/youtube.mjs
const home = await page(`https://www.youtube.com/@${handle}`);
const channelId = /<meta itemprop="identifier" content="(UC[\w-]{22})"/.exec(home)?.[1]
  ?? /"externalId":"(UC[\w-]{22})"/.exec(home)?.[1];
...
const live = await page(`https://www.youtube.com/@${handle}/live`);
const isLive = live.includes('"isLiveNow":true');
```

Comment e duita design decision lekha ache:

- **Video id na, channel id diye embed.** Live stream protibar restart hole notun video id pay. `live_stream?channel=UC…` embed shob shomoy channel er ekhonkar live stream follow kore, ar kichu na chole YouTube nijer "offline" notice dekhay.
- **"Live kina" shudhu order thik kore.** Datacenter IP theke YouTube prayi `/live` marker chara dey, tai marker na thaka mane channel bondho, eta proman hoy na. Live gulo age jay; er jonno kauke bad deya hoy na.

Result `node_modules/.cache/torongo-youtube.json` e cache hoy. YouTube lookup refuse korle gotokaler channel id use hoy.

## List e merge

```js
// scripts/build-data.mjs
const url = `yt:${y.channelId}`; // the channel's live embed follows it when a stream restarts with a new video id
if (same) { same.urls.push(url); same.ytLive = true; same.ytOn = y.live; continue; }
list.push({
  id: `YT.${y.handle}`, name: y.name, ... urls: [url], quality: '', flags: 4, ytLive: true, ytOn: y.live,
});
```

- iptv-org e eki channel age theke thakle (eki country, normalised name), YouTube link tar HLS link gulor pore **fallback hishebe jog** hoy.
- Na thakle flag `4` ("plays from YouTube") shoho notun channel hoy.

## Run time: `<video>` er bodole iframe

```tsx
// src/components/App.tsx
const path = /^UC[\w-]{22}$/.test(yt) ? `live_stream?channel=${yt}&` : `${yt}?`;
return `https://www.youtube-nocookie.com/embed/${path}autoplay=1&mute=${muted ? 1 : 0}&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
```

- `youtube-nocookie.com`: privacy-enhanced embed domain.
- `enablejsapi=1`: page iframe control korte pare. Mute bodlale `postMessage` pathano hoy, player reload hoy na:

```tsx
// src/components/App.tsx
ytFrame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: muted ? 'mute' : 'unMute', args: [] }), '*');
```

- `ytSrc` shudhu `[yt]` er upor memoised, tai mute toggle korle URL abar banano hoy na (banale video restart hoto).

YouTube channel e hover preview ar picture-in-picture nai: egulor jonno page er nijer control e ekta `<video>` element lage.
