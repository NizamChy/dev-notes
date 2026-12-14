---
title: "Watching features: remote keys, favorites, mini player, map"
summary: "Shareable #channel links, a TV-remote keyboard, favorites in localStorage, a mini player via IntersectionObserver, picture-in-picture, install prompt and a build-time world map."
---

All of this lives in `src/components/App.tsx`, one Preact component with hooks.

## Shareable links: `#channel-id`

```tsx
// src/components/App.tsx
history.replaceState(null, '', `#${ch.id}`);
```

Every tune writes the channel id into the URL hash with `replaceState` (not `pushState`), so zapping 20 channels doesn't fill the Back button history. On load, the hash is looked up first in the featured rows and favorites (already in `meta.json`); only if it isn't there does the page load the full `channels.json`. A `hashchange` listener handles links clicked while the page is open.

## A keyboard like a TV remote

```tsx
// src/components/App.tsx
if (t.closest('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); userTuned.current = true; step(-1); }
...
else if (/^\d$/.test(e.key)) { setWantAll(true); setDigits((d) => (d + e.key).slice(-4)); }
```

- ↑/↓ zap within the current **lineup** (the row the channel was picked from), wrapping around with `(i + dir + length) % length`.
- Digits build a 4-digit number; after 1.3 s of no typing, the page tunes to that channel number. The first digit also triggers loading the full list.
- M mute, F full screen (`requestFullscreen` on the stage), P picture-in-picture.
- Keys are ignored while typing in search, or with Ctrl/Cmd/Alt (so browser shortcuts still work).

## Favorites and recently watched, no account

```ts
// src/lib/channels.ts
pushRecent(ch: Channel): Channel[] {
  const next = [ch, ...read(RECENT).filter((c) => c.id !== ch.id)].slice(0, RECENT_MAX);
  write(RECENT, next);
  return next;
},
```

- Stored in `localStorage` under `torongo:favorites` and `torongo:recent` (max 20, newest first, no duplicates).
- `read()` validates what it parses (`c.id`, `Array.isArray(c.urls)`), and both `read`/`write` are in `try/catch`: storage can be full, blocked (private mode), or edited by hand.
- A channel is added to "recent" only when it actually reaches `playing` **and** the user chose it, not during auto-tune.

## Mini player

```tsx
// src/components/App.tsx
const io = new IntersectionObserver(([e]) => setMini(e.intersectionRatio < 0.35), { threshold: [0, 0.35, 1] });
```

When less than 35% of the player slot is visible, the stage gets the `is-mini` class and floats in a corner. The **same** `<video>` element is restyled, not copied, so playback never restarts. The slot keeps its height (`aspect-ratio: 16 / 9`) so the page doesn't jump.

## Picture-in-picture and install

- PiP uses `video.requestPictureInPicture()`, shown only if `document.pictureInPictureEnabled`, disabled for YouTube (cross-origin iframe).
- Install: the `beforeinstallprompt` event is saved with `preventDefault()`, and an **Install app** button calls `prompt()` later, at a moment the user chooses.

## The world map, projected at build time

```js
// scripts/lib/map.mjs
// World map: one SVG path per country, projected here at build time so the page needs no map library.
const projection = geoEqualEarth().fitSize([W, H], geo);
```

- `world-atlas` 110m shapes → `d3-geo` Equal Earth projection → SVG path strings, decimals cut to one place.
- Tiny countries missing from the 110m map (Singapore, Maldives, Hong Kong …) are drawn as dots from a hand-written longitude/latitude table.
- The browser just renders `<path d=…>`; brightness uses a log scale so India with hundreds of channels doesn't make every other country look empty.
- One `onClick` on the `<svg>` reads `data-c` from the clicked path (event delegation) instead of 200 handlers.

## The tune animation

On channel change, the stage shows either old-TV **static** or the Torongo **wave** (the default). The choice is saved as `torongo:tune`; a tiny inline script in `index.astro` sets `<html data-tune>` before first paint, so there is no flash of the wrong one. Both respect `prefers-reduced-motion`.
