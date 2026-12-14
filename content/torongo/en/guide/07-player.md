---
title: "The player: usePlayer, hls.js on demand and fallbacks"
summary: "A Preact hook tries each stream link in turn, uses native HLS on Safari and hls.js elsewhere, times out after 15 s, jumps to the best quality and ignores stale attempts."
---

`src/lib/player.ts` exports `usePlayer(videoRef, onFail)`. It returns `{ state, play, yt }`, where `state` is `'idle' | 'tuning' | 'playing' | 'failed'`.

## Native HLS or hls.js

```ts
// src/lib/player.ts
const nativeHls = (v: HTMLVideoElement) => v.canPlayType('application/vnd.apple.mpegurl') !== '' && !(window as any).MediaSource;
```

- **Native path** (typically Safari on iPhone): the browser can play `.m3u8` itself and there is no `window.MediaSource`. Just set `video.src`.
- **Everyone else** (Chrome, Firefox, desktop Safari) needs hls.js, which downloads segments and feeds them to the `<video>` through Media Source Extensions.

hls.js is imported lazily, and only the `light` build (no subtitles, no DRM):

```ts
// src/lib/player.ts
const { default: H } = await import('hls.js/light');
```

So the first page load doesn't pay for the player library. `src/hls-light.d.ts` declares the module types because `hls.js/light` ships none.

## Try each link, with a timeout

```ts
// src/lib/player.ts
for (const url of ch.urls) {
  if (my !== token.current) return;
  if (url.startsWith('yt:')) { ... setYt(url.slice(3)); setState('playing'); return; }
  const ok = await new Promise<boolean>(async (resolve) => {
    const timer = setTimeout(() => resolve(false), 15000);
    const done = (r: boolean) => { clearTimeout(timer); resolve(r); };
    ...
    h.on(H.Events.MANIFEST_PARSED, () => {
      h.nextLevel = h.levels.length - 1; // jump straight to the best quality the stream offers
      v.play().catch(() => {});
    });
    h.on(H.Events.FRAG_BUFFERED, () => done(true));
    h.on(H.Events.ERROR, (_e, d) => { if (d.fatal) { h.destroy(); ... done(false); } });
    h.loadSource(url);
    h.attachMedia(v);
  });
  if (my !== token.current) return;
  if (ok) { setState('playing'); return; }
}
setState('failed');
onFail();
```

- Up to 3 links per channel (from the build). The first that buffers a fragment wins.
- **15 s timeout** per link: a stream that never answers doesn't leave the user on "tuning" forever.
- `FRAG_BUFFERED` = real video data arrived, a stronger signal than "manifest loaded".
- `nextLevel = levels.length - 1`: start at the top quality instead of hls.js's usual slow ramp-up.
- Only **fatal** errors count; hls.js recovers from non-fatal ones itself.

## The token: ignore stale attempts

```ts
// src/lib/player.ts
const token = useRef(0);
...
const my = ++token.current;
```

The user can zap three channels in one second. Each `play()` call takes a new number. After every `await`, the code checks `my !== token.current` and quits if a newer call has started. Without this, a slow first channel could finish later and take over the screen. It is the same idea as an `AbortController` or "latest request wins".

`stop()` destroys the previous hls.js instance before each new channel, and the `useEffect(() => stop, [])` cleanup destroys it on unmount, so no stream keeps downloading in the background.

## Hover preview

`startPreview()` plays a tiny muted preview inside a tile after the pointer rests on it for 650 ms (only on devices with a real mouse: `(hover: hover) and (pointer: fine)`):

```ts
// src/lib/player.ts
h = new H({ startLevel: 0, capLevelToPlayerSize: true, maxBufferLength: 6, maxMaxBufferLength: 8 });
```

Lowest quality, small buffer, capped to the tile size: cheap on bandwidth. It returns a cleanup function that destroys hls.js and empties the `<video>`.

## Failure UI

If every link fails: "*X* isn't broadcasting right now, or only plays in its home country" (the second part only for geo-flagged channels) with a **Next channel** button.
