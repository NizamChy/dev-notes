---
title: "Player: usePlayer, dorkar hole hls.js, ar fallback"
summary: "Ekta Preact hook protita stream link palakrome try kore, native HLS thakle sheta, na hole hls.js, 15 s pore timeout, shera quality te laph dey ar purono chesta ignore kore."
---

`src/lib/player.ts` `usePlayer(videoRef, onFail)` export kore. Eta `{ state, play, yt }` return kore, jekhane `state` holo `'idle' | 'tuning' | 'playing' | 'failed'`.

## Native HLS naki hls.js

```ts
// src/lib/player.ts
const nativeHls = (v: HTMLVideoElement) => v.canPlayType('application/vnd.apple.mpegurl') !== '' && !(window as any).MediaSource;
```

- **Native path** (shadharonoto iPhone er Safari): browser nijei `.m3u8` chalate pare ar `window.MediaSource` nai. Shudhu `video.src` set koro.
- **Baki shobai** (Chrome, Firefox, desktop Safari) hls.js lage, ja segment download kore Media Source Extensions diye `<video>` ke dey.

hls.js lazy import hoy, ar shudhu `light` build (subtitle, DRM er moto extra chara):

```ts
// src/lib/player.ts
const { default: H } = await import('hls.js/light');
```

Tai prothom page load e player library r khoroch nai. `hls.js/light` nijer type dey na, tai `src/hls-light.d.ts` module type declare kore.

## Protita link try, timeout shoho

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

- Protita channel e shorbochcho 3 ta link (build theke). Jeta prothom ekta fragment buffer kore, shetai jete.
- Protita link e **15 s timeout**: je stream uttor-i dey na, sheta user ke chirokal "tuning" e rakhe na.
- `FRAG_BUFFERED` = shottikarer video data esheche, "manifest loaded" er cheye shokto signal.
- `nextLevel = levels.length - 1`: hls.js er shadharon dhire dhire barar bodole shorashori shera quality.
- Shudhu **fatal** error gona hoy; non-fatal error theke hls.js nijei shamle ney.

## Token: purono chesta ignore

```ts
// src/lib/player.ts
const token = useRef(0);
...
const my = ++token.current;
```

User ek second e tin ta channel bodlate pare. Protita `play()` call ekta notun number ney. Protita `await` er pore code `my !== token.current` check kore, notun call shuru hoye thakle ber hoye jay. Eta na thakle dhir prothom channel pore shesh hoye screen dokhol kore nite parto. `AbortController` ba "latest request wins" er eki idea.

`stop()` protita notun channel er age ager hls.js instance destroy kore, ar `useEffect(() => stop, [])` cleanup unmount e destroy kore, tai background e kono stream download cholte thake na.

## Hover preview

Pointer ekta tile er upor 650 ms thamle `startPreview()` tile er bhitore chhoto muted preview chalay (shudhu ashol mouse ache emon device e: `(hover: hover) and (pointer: fine)`):

```ts
// src/lib/player.ts
h = new H({ startLevel: 0, capLevelToPlayerSize: true, maxBufferLength: 6, maxMaxBufferLength: 8 });
```

Shobcheye kom quality, chhoto buffer, tile er size porjonto: bandwidth kom khoroch. Eta ekta cleanup function return kore ja hls.js destroy kore ar `<video>` khali kore.

## Fail hole UI

Shob link fail korle: "*X* isn't broadcasting right now, or only plays in its home country" (ditiyo ongsho shudhu geo flag thakle) ar ekta **Next channel** button.
