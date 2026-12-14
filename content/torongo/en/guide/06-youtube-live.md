---
title: "YouTube live channels: Bangla news without an HLS link"
summary: "Official broadcasters' YouTube live streams listed in youtube.json, looked up at build time, stored as yt:<channelId>, and played with YouTube's own embed."
---

Most Bangladeshi news channels have no public HLS link, but they stream 24/7 on their official YouTube channels. `scripts/youtube.json` lists them by handle:

```json
// scripts/youtube.json
{ "handle": "somoynews360", "name": "Somoy TV", "country": "BD", "cats": ["news"] },
{ "handle": "JamunaTVbd", "name": "Jamuna TV", "country": "BD", "cats": ["news"] },
```

## Build time: find the channel id (no API key)

`scripts/lib/youtube.mjs` loads the public channel page and its `/live` page and reads values out of the HTML:

```js
// scripts/lib/youtube.mjs
const home = await page(`https://www.youtube.com/@${handle}`);
const channelId = /<meta itemprop="identifier" content="(UC[\w-]{22})"/.exec(home)?.[1]
  ?? /"externalId":"(UC[\w-]{22})"/.exec(home)?.[1];
...
const live = await page(`https://www.youtube.com/@${handle}/live`);
const isLive = live.includes('"isLiveNow":true');
```

Two design decisions are written in the comments:

- **Embed by channel id, not video id.** A live stream gets a new video id every time it restarts. The embed `live_stream?channel=UC…` always follows the channel's current live stream, and YouTube shows its own "offline" notice if nothing is on.
- **"Is it live?" only orders the list.** From datacenter IPs YouTube often serves `/live` without the marker, so a missing marker can't prove the channel is off. Live ones go first; nobody is removed for it.

Results are cached in `node_modules/.cache/torongo-youtube.json`. If YouTube refuses a lookup, yesterday's channel id is reused.

## Merging into the list

```js
// scripts/build-data.mjs
const url = `yt:${y.channelId}`; // the channel's live embed follows it when a stream restarts with a new video id
if (same) { same.urls.push(url); same.ytLive = true; same.ytOn = y.live; continue; }
list.push({
  id: `YT.${y.handle}`, name: y.name, ... urls: [url], quality: '', flags: 4, ytLive: true, ytOn: y.live,
});
```

- If iptv-org already has the same channel (same country, normalised name), the YouTube link is **added as a fallback** after its HLS links.
- Otherwise it becomes a new channel with flag `4` ("plays from YouTube").

## Run time: an iframe instead of `<video>`

```tsx
// src/components/App.tsx
const path = /^UC[\w-]{22}$/.test(yt) ? `live_stream?channel=${yt}&` : `${yt}?`;
return `https://www.youtube-nocookie.com/embed/${path}autoplay=1&mute=${muted ? 1 : 0}&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
```

- `youtube-nocookie.com`: the privacy-enhanced embed domain.
- `enablejsapi=1`: lets the page control the iframe. Mute changes are sent with `postMessage`, so the player isn't reloaded:

```tsx
// src/components/App.tsx
ytFrame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: muted ? 'mute' : 'unMute', args: [] }), '*');
```

- `ytSrc` is memoised on `[yt]` only, so toggling mute does not rebuild the URL (which would restart the video).

Hover preview and picture-in-picture are skipped for YouTube channels: they need a `<video>` element the page controls.
