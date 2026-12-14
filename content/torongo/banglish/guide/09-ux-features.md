---
title: "Dekhar feature: remote key, favorite, mini player, map"
summary: "Share kora jay emon #channel link, TV remote er moto keyboard, localStorage e favorite, IntersectionObserver diye mini player, picture-in-picture, install prompt ar build time e banano world map."
---

Eshob-i `src/components/App.tsx` e, hooks shoho ekta Preact component.

## Share korar link: `#channel-id`

```tsx
// src/components/App.tsx
history.replaceState(null, '', `#${ch.id}`);
```

Protibar tune korle channel id URL hash e `replaceState` diye lekha hoy (`pushState` na), tai 20 ta channel bodlaleo Back button er history bhore jay na. Load er shomoy hash age featured row ar favorite e khoja hoy (egulo `meta.json` ei ache); sheikhane na pele tokhoni puro `channels.json` load hoy. Page khola obosthay click kora link `hashchange` listener shamlay.

## TV remote er moto keyboard

```tsx
// src/components/App.tsx
if (t.closest('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); userTuned.current = true; step(-1); }
...
else if (/^\d$/.test(e.key)) { setWantAll(true); setDigits((d) => (d + e.key).slice(-4)); }
```

- ↑/↓ ekhonkar **lineup** er moddhe channel bodlay (je row theke channel bachha hoyeche), `(i + dir + length) % length` diye ghure ashe.
- Digit diye 4 ongker number toiri hoy; 1.3 s kichu type na korle page oi channel number e jay. Prothom digit ei puro list load shuru hoy.
- M mute, F full screen (stage e `requestFullscreen`), P picture-in-picture.
- Search e type korar shomoy, ba Ctrl/Cmd/Alt thakle key ignore hoy (browser shortcut kaj kore).

## Account chara favorite ar recently watched

```ts
// src/lib/channels.ts
pushRecent(ch: Channel): Channel[] {
  const next = [ch, ...read(RECENT).filter((c) => c.id !== ch.id)].slice(0, RECENT_MAX);
  write(RECENT, next);
  return next;
},
```

- `localStorage` e `torongo:favorites` ar `torongo:recent` name e thake (shorbochcho 20, notun ta age, duplicate nai).
- `read()` parse kora jinish validate kore (`c.id`, `Array.isArray(c.urls)`), ar `read`/`write` duitai `try/catch` e: storage bhora, block (private mode), ba hate edit kora hote pare.
- Channel "recent" e jog hoy shudhu jokhon shottii `playing` e pouchay **ar** user nije bechheche, auto-tune e na.

## Mini player

```tsx
// src/components/App.tsx
const io = new IntersectionObserver(([e]) => setMini(e.intersectionRatio < 0.35), { threshold: [0, 0.35, 1] });
```

Player slot er 35% er kom dekha gele stage `is-mini` class pay ar konay bhashe. **Eki** `<video>` element er style bodlay, copy hoy na, tai playback kokhono restart hoy na. Slot er height theke jay (`aspect-ratio: 16 / 9`), tai page laph dey na.

## Picture-in-picture ar install

- PiP `video.requestPictureInPicture()` use kore, shudhu `document.pictureInPictureEnabled` hole dekhay, YouTube e bondho (cross-origin iframe).
- Install: `beforeinstallprompt` event `preventDefault()` diye rekhe deya hoy, ar **Install app** button pore user er pochonder shomoy `prompt()` call kore.

## World map, build time e project kora

```js
// scripts/lib/map.mjs
// World map: one SVG path per country, projected here at build time so the page needs no map library.
const projection = geoEqualEarth().fitSize([W, H], geo);
```

- `world-atlas` 110m shape → `d3-geo` Equal Earth projection → SVG path string, doshomik ek ghore kata.
- 110m map e nai emon chhoto desh (Singapore, Maldives, Hong Kong …) hate lekha longitude/latitude table theke dot hishebe aka.
- Browser shudhu `<path d=…>` render kore; brightness log scale e, tai shoto shoto channel er India baki shob desh ke faka dekhay na.
- `<svg>` e ekta-i `onClick` click kora path er `data-c` pore (event delegation), 200 ta handler na.

## Tune animation

Channel bodlale stage purono TV r **static** ba Torongo **wave** (default) dekhay. Pochondo `torongo:tune` name e save hoy; `index.astro` er chhoto inline script prothom paint er agei `<html data-tune>` set kore, tai bhul tar flash hoy na. Duitai `prefers-reduced-motion` mane.
