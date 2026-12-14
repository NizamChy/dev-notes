---
title: "Intro: loader, scroll lock আর clip-path wipe"
summary: "নকল progress counter, intro থাকাকালীন Lenis lock, AnimatePresence exit দিয়ে গোল wipe, আর একটা আসল bug যেটা page আটকে দিত।"
---

Intro হলো পুরো screen-এর একটা layer (`fixed inset-0 z-[180]`), বড় "CRUNCH" লেখার পেছনে 3D chips। Counter 100% পর্যন্ত চলে, তারপর layer টা ছোট হতে থাকা গোল হয়ে মিলিয়ে যায়। **Skip intro** button-ও আছে।

## Progress counter

```tsx
// src/components/Intro.tsx
let p = 0;
const timer = setInterval(() => {
  p = Math.min(100, p + Math.random() * 2.2 + 0.5);
  setProgress(Math.floor(p));
  if (p >= 100) clearInterval(timer);
}, 45);
```

এটা **নকল** loader। কিছুই download হচ্ছে না; শুধু সময় দেওয়া যাতে 3D scene টা দেখানো যায়। Random step-এ এটা জীবন্ত লাগে। প্রতি 20%-এ লেখা বদলায় (`stage = Math.floor(progress / 20)`, "Slicing paper-thin", "Frying till golden"...)।

## Exit wipe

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

- বন্ধ করা মানে শুধু `open = false`। `AnimatePresence` element টা `exit` চালানো পর্যন্ত mount রাখে, তারপর সরায়।
- `clip-path: circle()` 150% (সব ঢেকে) থেকে 0% পর্যন্ত animate। Clip-path GPU-র জন্য সস্তা, layout লাগে না।
- `onExitComplete` wipe-এর **পরে** চলে: scroll আবার চালু, আর `Site` কে জানানো যে hero animate করতে পারে।

`close()` একটা ref (`closed.current`) দিয়ে পাহারা দেওয়া, তাই Skip আর auto-close timer দুজনেই এটা চালাতে পারে না।

## Scroll lock, আর bug টা

Intro থাকাকালীন page scroll হবে না। প্রথম version-এ ছিল:

```ts
const lock = setInterval(() => getLenis()?.stop(), 50);
```

Polling লাগত কারণ `Intro` আর `SmoothScroll` একসাথে mount হয়, Lenis তখনো না-ও থাকতে পারে। কিন্তু `Intro` **কখনো unmount হয় না** (শুধু ভেতরের `motion.div` হয়), তাই interval প্রতি 50 ms-এ `stop()` call করতে থাকত চিরকাল, `onExitComplete` `start()` call করার পরেও। ফল: intro-র পরে page scroll হতো না।

Fix (commit "Fix page not scrolling after intro"):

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

শিক্ষা: `useEffect`-এর cleanup শুধু unmount-এ চলে। Component যদি চিরকাল থাকে, interval কে **নিজেকে** clear করতে হবে।

## 3D scene load করা

```tsx
// src/components/Intro.tsx
const ChipField = dynamic(() => import("./ChipField"), { ssr: false });
```

three.js-এর `window` আর WebGL লাগে, তাই server-এ render হয় না। `next/dynamic` + `ssr: false` three.js কে আলাদা chunk-এ ভাগও করে, শুধু client-এ load হয়।
