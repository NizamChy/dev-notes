---
title: "দেখার feature: remote key, favorite, mini player, map"
summary: "Share করা যায় এমন #channel link, TV remote-এর মতো keyboard, localStorage-এ favorite, IntersectionObserver দিয়ে mini player, picture-in-picture, install prompt আর build time-এ বানানো world map।"
---

এসবই `src/components/App.tsx`-এ, hooks সহ একটা Preact component।

## Share করার link: `#channel-id`

```tsx
// src/components/App.tsx
history.replaceState(null, '', `#${ch.id}`);
```

প্রতিবার tune করলে channel id URL hash-এ `replaceState` দিয়ে লেখা হয় (`pushState` না), তাই 20 টা channel বদলালেও Back button-এর history ভরে যায় না। Load-এর সময় hash আগে featured row আর favorite-এ খোঁজা হয় (এগুলো `meta.json`-এই আছে); সেখানে না পেলে তখনই পুরো `channels.json` load হয়। Page খোলা অবস্থায় click করা link `hashchange` listener সামলায়।

## TV remote-এর মতো keyboard

```tsx
// src/components/App.tsx
if (t.closest('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); userTuned.current = true; step(-1); }
...
else if (/^\d$/.test(e.key)) { setWantAll(true); setDigits((d) => (d + e.key).slice(-4)); }
```

- ↑/↓ এখনকার **lineup**-এর মধ্যে channel বদলায় (যে row থেকে channel বাছা হয়েছে), `(i + dir + length) % length` দিয়ে ঘুরে আসে।
- Digit দিয়ে 4 অঙ্কের number তৈরি হয়; 1.3 s কিছু type না করলে page ঐ channel number-এ যায়। প্রথম digit-এই পুরো list load শুরু হয়।
- M mute, F full screen (stage-এ `requestFullscreen`), P picture-in-picture।
- Search-এ type করার সময়, বা Ctrl/Cmd/Alt থাকলে key উপেক্ষা হয় (browser shortcut কাজ করে)।

## Account ছাড়া favorite আর recently watched

```ts
// src/lib/channels.ts
pushRecent(ch: Channel): Channel[] {
  const next = [ch, ...read(RECENT).filter((c) => c.id !== ch.id)].slice(0, RECENT_MAX);
  write(RECENT, next);
  return next;
},
```

- `localStorage`-এ `torongo:favorites` আর `torongo:recent` নামে থাকে (সর্বোচ্চ 20, নতুনটা আগে, duplicate নেই)।
- `read()` parse করা জিনিস validate করে (`c.id`, `Array.isArray(c.urls)`), আর `read`/`write` দুটোই `try/catch`-এ: storage ভরা, block (private mode), বা হাতে edit করা হতে পারে।
- Channel "recent"-এ যোগ হয় শুধু যখন সত্যিই `playing`-এ পৌঁছায় **আর** user নিজে বেছেছে, auto-tune-এ না।

## Mini player

```tsx
// src/components/App.tsx
const io = new IntersectionObserver(([e]) => setMini(e.intersectionRatio < 0.35), { threshold: [0, 0.35, 1] });
```

Player slot-এর 35%-এর কম দেখা গেলে stage `is-mini` class পায় আর কোণায় ভাসে। **একই** `<video>` element-এর style বদলায়, copy হয় না, তাই playback কখনো restart হয় না। Slot-এর height থেকে যায় (`aspect-ratio: 16 / 9`), তাই page লাফ দেয় না।

## Picture-in-picture আর install

- PiP `video.requestPictureInPicture()` ব্যবহার করে, শুধু `document.pictureInPictureEnabled` হলে দেখায়, YouTube-এ বন্ধ (cross-origin iframe)।
- Install: `beforeinstallprompt` event `preventDefault()` দিয়ে রেখে দেওয়া হয়, আর **Install app** button পরে user-এর পছন্দের সময় `prompt()` call করে।

## World map, build time-এ project করা

```js
// scripts/lib/map.mjs
// World map: one SVG path per country, projected here at build time so the page needs no map library.
const projection = geoEqualEarth().fitSize([W, H], geo);
```

- `world-atlas` 110m shape → `d3-geo` Equal Earth projection → SVG path string, দশমিক এক ঘরে কাটা।
- 110m map-এ নেই এমন ছোট দেশ (Singapore, Maldives, Hong Kong …) হাতে লেখা longitude/latitude table থেকে dot হিসেবে আঁকা।
- Browser শুধু `<path d=…>` render করে; brightness log scale-এ, তাই শত শত channel-এর India বাকি সব দেশকে ফাঁকা দেখায় না।
- `<svg>`-এ একটাই `onClick` click করা path-এর `data-c` পড়ে (event delegation), 200 টা handler না।

## Tune animation

Channel বদলালে stage পুরনো TV-র **static** বা Torongo **wave** (default) দেখায়। পছন্দ `torongo:tune` নামে save হয়; `index.astro`-এর ছোট inline script প্রথম paint-এর আগেই `<html data-tune>` set করে, তাই ভুলটার flash হয় না। দুটোই `prefers-reduced-motion` মানে।
