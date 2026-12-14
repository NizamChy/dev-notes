---
title: "Player: usePlayer, দরকার হলে hls.js, আর fallback"
summary: "একটা Preact hook প্রতিটা stream link পালাক্রমে চেষ্টা করে, native HLS থাকলে সেটা, না হলে hls.js, 15 s পর timeout, সেরা quality-তে লাফ দেয় আর পুরনো চেষ্টা উপেক্ষা করে।"
---

`src/lib/player.ts` `usePlayer(videoRef, onFail)` export করে। এটা `{ state, play, yt }` return করে, যেখানে `state` হলো `'idle' | 'tuning' | 'playing' | 'failed'`।

## Native HLS নাকি hls.js

```ts
// src/lib/player.ts
const nativeHls = (v: HTMLVideoElement) => v.canPlayType('application/vnd.apple.mpegurl') !== '' && !(window as any).MediaSource;
```

- **Native path** (সাধারণত iPhone-এর Safari): browser নিজেই `.m3u8` চালাতে পারে আর `window.MediaSource` নেই। শুধু `video.src` set করো।
- **বাকি সবাই** (Chrome, Firefox, desktop Safari) hls.js লাগে, যেটা segment download করে Media Source Extensions দিয়ে `<video>`-কে দেয়।

hls.js lazy import হয়, আর শুধু `light` build (subtitle, DRM এর মতো extra ছাড়া):

```ts
// src/lib/player.ts
const { default: H } = await import('hls.js/light');
```

তাই প্রথম page load-এ player library-র খরচ নেই। `hls.js/light` নিজের type দেয় না, তাই `src/hls-light.d.ts` module type declare করে।

## প্রতিটা link চেষ্টা, timeout সহ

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

- প্রতিটা channel-এ সর্বোচ্চ 3 টা link (build থেকে)। যেটা প্রথম একটা fragment buffer করে, সেটাই জেতে।
- প্রতিটা link-এ **15 s timeout**: যে stream উত্তরই দেয় না, সেটা user-কে চিরকাল "tuning"-এ রাখে না।
- `FRAG_BUFFERED` = সত্যিকারের video data এসেছে, "manifest loaded"-এর চেয়ে শক্ত signal।
- `nextLevel = levels.length - 1`: hls.js-এর সাধারণ ধীরে ধীরে বাড়ার বদলে সরাসরি সেরা quality।
- শুধু **fatal** error গোনা হয়; non-fatal error থেকে hls.js নিজেই সামলে নেয়।

## Token: পুরনো চেষ্টা উপেক্ষা

```ts
// src/lib/player.ts
const token = useRef(0);
...
const my = ++token.current;
```

User এক সেকেন্ডে তিনটা channel বদলাতে পারে। প্রতিটা `play()` call একটা নতুন number নেয়। প্রতিটা `await`-এর পর code `my !== token.current` check করে, নতুন call শুরু হয়ে থাকলে বের হয়ে যায়। এটা না থাকলে ধীর প্রথম channel পরে শেষ হয়ে screen দখল করে নিতে পারত। `AbortController` বা "latest request wins"-এর একই idea।

`stop()` প্রতিটা নতুন channel-এর আগে আগের hls.js instance destroy করে, আর `useEffect(() => stop, [])` cleanup unmount-এ destroy করে, তাই background-এ কোনো stream download চলতে থাকে না।

## Hover preview

Pointer একটা tile-এর উপর 650 ms থামলে `startPreview()` tile-এর ভেতরে ছোট muted preview চালায় (শুধু আসল mouse আছে এমন device-এ: `(hover: hover) and (pointer: fine)`):

```ts
// src/lib/player.ts
h = new H({ startLevel: 0, capLevelToPlayerSize: true, maxBufferLength: 6, maxMaxBufferLength: 8 });
```

সবচেয়ে কম quality, ছোট buffer, tile-এর size পর্যন্ত: bandwidth কম খরচ। এটা একটা cleanup function return করে যেটা hls.js destroy করে আর `<video>` খালি করে।

## Fail হলে UI

সব link fail করলে: "*X* isn't broadcasting right now, or only plays in its home country" (দ্বিতীয় অংশ শুধু geo flag থাকলে) আর একটা **Next channel** button।
