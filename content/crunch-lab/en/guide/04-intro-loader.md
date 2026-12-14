---
title: "Intro: loader, scroll lock and the clip-path wipe"
summary: "A fake progress counter, locking Lenis while the intro is up, AnimatePresence exit as a circular wipe, and a real bug that froze the page."
---

The intro is a full-screen layer (`fixed inset-0 z-[180]`) with 3D chips behind a big "CRUNCH" title. A counter runs to 100%, then the layer wipes away as a shrinking circle. There is a **Skip intro** button.

## The progress counter

```tsx
// src/components/Intro.tsx
let p = 0;
const timer = setInterval(() => {
  p = Math.min(100, p + Math.random() * 2.2 + 0.5);
  setProgress(Math.floor(p));
  if (p >= 100) clearInterval(timer);
}, 45);
```

It's a **fake** loader. Nothing is being downloaded; it is pacing so the 3D scene has time to show off. Random steps make it feel organic. The label text changes every 20% (`stage = Math.floor(progress / 20)`, "Slicing paper-thin", "Frying till golden"...).

## The exit wipe

```tsx
// src/components/Intro.tsx
<AnimatePresence
  onExitComplete={() => {
    getLenis()?.start();
    onDone();
  }}
>
  {open && (
    <motion.div
      key="intro"
      initial={{ clipPath: "circle(150% at 50% 50%)" }}
      exit={{ clipPath: "circle(0% at 50% 50%)", transition: { duration: 1.05, ease: [0.76, 0, 0.24, 1] } }}
    >
```

- Closing just sets `open = false`. `AnimatePresence` keeps the element mounted long enough to play `exit`, then removes it.
- `clip-path: circle()` is animated from 150% (covers everything) to 0%. Clip-path is cheap for the GPU, no layout.
- `onExitComplete` fires **after** the wipe: restart scrolling and tell `Site` that the hero can animate.

`close()` is guarded with a ref (`closed.current`) so Skip + the auto-close timer can't both run it.

## Locking scroll, and the bug

While the intro is up, the page must not scroll. The first version did:

```ts
const lock = setInterval(() => getLenis()?.stop(), 50);
```

Polling was needed because `Intro` and `SmoothScroll` mount together and Lenis may not exist yet. But `Intro` **never unmounts** (only its inner `motion.div` does), so the interval kept calling `stop()` every 50 ms forever, even after `onExitComplete` called `start()`. Result: the page could not scroll after the intro.

The fix (commit "Fix page not scrolling after intro"):

```ts
// src/components/Intro.tsx
// Stop Lenis once it exists, then stop polling (it is restarted in onExitComplete).
const lock = setInterval(() => {
  const l = getLenis();
  if (!l) return;
  if (!closed.current) l.stop();
  clearInterval(lock);
}, 50);
```

Lesson: a cleanup in `useEffect` only runs on unmount. If the component lives forever, an interval must clear **itself**.

## Loading the 3D scene

```tsx
// src/components/Intro.tsx
const ChipField = dynamic(() => import("./ChipField"), { ssr: false });
```

three.js needs `window` and WebGL, so it can't render on the server. `next/dynamic` with `ssr: false` also splits three.js into its own chunk, loaded only on the client.
