---
title: "GSAP burst: function value, onUpdate counter, seeded random"
summary: "Pinned story-র শেষের বিস্ফোরণ, সরাসরি DOM-এ লেখা live counter, আর random number কেন seeded।"
---

## কাঁপা, flash, বিস্ফোরণ

```tsx
// src/components/Inside.tsx
.to(q(".bag3d"), { rotateY: 360, rotateZ: 0, scale: 0.9, duration: 0.8 }, 6)
.to(q(".bag3d"), { x: "+=6", rotateZ: 4, duration: 0.05, repeat: 7, yoyo: true, ease: "none" }, 6.8)
.to(q(".flash"), { autoAlpha: 0.9, duration: 0.15 }, 7.2)
.to(q(".flash"), { autoAlpha: 0, duration: 0.6 }, 7.35)
.to(
  q(".fly-chip"),
  {
    autoAlpha: 1,
    scale: 1,
    x: (i) => `${chips[i].x}vw`,
    y: (i) => `${chips[i].y}vh`,
    rotate: (i) => chips[i].rot,
    duration: 2,
    ease: "power3.out",
    stagger: 0.004,
  },
  7.2
)
.fromTo(q(".burst-label"), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.5 }, 7.6)
.to({}, { duration: 0.6 });
```

- **কাঁপা**: ছোট tween (`0.05`), `repeat: 7, yoyo: true` দিয়ে আগে-পিছে যায়। `x: "+=6"` এখনকার x-এর আপেক্ষিক।
- **Flash**: পুরো screen-এর cream layer 0.9 opacity-তে, আবার ফেরত। Bag থেকে chips-এ যাওয়ার "কাট" টা লুকায়।
- **Function-based value**: `x: (i) => ...` প্রতিটা target-এর জন্য তার index দিয়ে একবার call হয়। একটা tween-এ 70টা chip 70 দিকে যায়।
- **`stagger: 0.004`**: প্রতিটা chip-এ খুব ছোট দেরি, তাই burst ছড়ায়, একসাথে flat pop না।
- **`.to({}, { duration: 0.6 })`**: একটা dummy object-এ খালি tween। শেষে ফাঁকা সময় যোগ করে, তাই pin ছাড়ার আগে শেষ হয়ে যাওয়া burst কিছুক্ষণ screen-এ থাকে।

## Live counter, React state ছাড়া

```tsx
// src/components/Inside.tsx
onUpdate: (self) => {
  const p = gsap.utils.clamp(0, 1, (self.progress - 0.72) / 0.28);
  if (speedRef.current) speedRef.current.textContent = (p * 60).toFixed(1);
},
```

- `onUpdate` প্রতিটা scroll update-এ চলে। `self.progress` পুরো trigger-এ 0..1।
- হিসাবটা শেষ 28% (burst) কে 0..1-এ map করে, তাই "chips / sec" শুধু বিস্ফোরণের সময় 0 → 60 হয়।
- Ref দিয়ে `textContent` লেখে। এখানে `setState` দিলে প্রতিটা scroll tick-এ পুরো section re-render হতো। Per-frame value-এর জন্য DOM-এ সরাসরি লেখা GSAP-এর সাধারণ নিয়ম।

## Seeded random কেন

```tsx
// src/components/Inside.tsx
/** deterministic pseudo random so SSR and client agree */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const chips = useMemo(() => {
  const r = seeded(42);
  return Array.from({ length: 70 }, () => { /* x, y, rot, size, blur from r() */ });
}, []);
```

Chip `<div>` গুলোর size HTML-এ থাকে। Next.js-এ client component-ও server-এ pre-render হয়। `Math.random()` দিলে server HTML আর client-এর প্রথম render-এ আলাদা size → hydration mismatch warning। Seeded generator (Park-Miller LCG, গুণক 16807) দুই দিকেই একই "random" list দেয়।

## একটা gradient id bug, যেটা fix হয়েছে

Burst-এর chip গুলো ছোট SVG, `url(#ins-chip-a)` দিয়ে ভরা। আগে প্রতিটা chip নিজের `<radialGradient>` declare করত একই id দিয়ে। এক document-এ duplicate id: browser প্রথমটা নেয়, তাই দুই নম্বর রং কখনো দেখাত না। Fix-এ gradient গুলো একবারই একটা লুকানো SVG-তে:

```tsx
// src/components/Inside.tsx
/** Shared gradients, defined once (each chip used to redeclare the same id, so only the first colour ever rendered). */
function ChipDefs() { /* <svg width="0" height="0"> with ins-chip-a and ins-chip-b */ }
```

বারবার use হওয়া `Bag.tsx` একই সমস্যা অন্যভাবে সামলায়: `useId()` দিয়ে প্রতিটা bag instance-এর gradient id আলাদা।

## Cleanup এক নজরে

- `useGSAP` unmount-এ context revert করে: timeline, ScrollTrigger, pin spacer, inline style।
- `SmoothScroll` ticker callback সরায় আর Lenis destroy করে।
- App-এর আর কোথাও GSAP নেই, তাই হাতে kill করার মতো কোনো trigger পড়ে থাকে না।
