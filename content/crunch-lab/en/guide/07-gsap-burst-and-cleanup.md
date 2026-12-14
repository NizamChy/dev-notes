---
title: "GSAP burst: function values, onUpdate counter, seeded random"
summary: "The explosion at the end of the pinned story, a live counter written straight to the DOM, and why the random numbers are seeded."
---

## Shake, flash, explode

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

- **Shake**: a tiny tween (`0.05`) with `repeat: 7, yoyo: true` goes back and forth. `x: "+=6"` is relative to the current x.
- **Flash**: a full-screen cream layer to 0.9 opacity and back. It hides the "cut" between bag and chips.
- **Function-based values**: `x: (i) => ...` is called once per target with its index. One tween sends 70 chips in 70 different directions.
- **`stagger: 0.004`**: tiny delay per chip so the burst spreads, not one flat pop.
- **`.to({}, { duration: 0.6 })`**: an empty tween on a dummy object. It adds dead time at the end so the finished burst stays on screen for a bit of scroll before the pin releases.

## The live counter, without React state

```tsx
// src/components/Inside.tsx
onUpdate: (self) => {
  const p = gsap.utils.clamp(0, 1, (self.progress - 0.72) / 0.28);
  if (speedRef.current) speedRef.current.textContent = (p * 60).toFixed(1);
},
```

- `onUpdate` fires on every scroll update. `self.progress` is 0..1 over the whole trigger.
- The math maps the last 28% (the burst) to 0..1, so the "chips / sec" number climbs 0 → 60 only during the explosion.
- It writes `textContent` through a ref. Using `setState` here would re-render the whole section on every scroll tick. Writing to the DOM directly is the normal GSAP way for per-frame values.

## Why a seeded random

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

The chip `<div>`s get their size in the HTML. Even client components are pre-rendered on the server in Next.js. With `Math.random()`, the server HTML and the first client render would have different sizes → hydration mismatch warning. A seeded generator (Park-Miller LCG, multiplier 16807) gives the same "random" list on both sides.

## A gradient id bug that was fixed

The burst chips are small SVGs filled with `url(#ins-chip-a)`. Earlier, each chip declared its own `<radialGradient>` with the same id. Duplicate ids in one document: the browser uses the first one, so the second colour never rendered. The fix defines the gradients once in a hidden SVG:

```tsx
// src/components/Inside.tsx
/** Shared gradients, defined once (each chip used to redeclare the same id, so only the first colour ever rendered). */
function ChipDefs() { /* <svg width="0" height="0"> with ins-chip-a and ins-chip-b */ }
```

The reusable `Bag.tsx` solves the same problem the other way: `useId()` makes every gradient id unique per bag instance.

## Cleanup recap

- `useGSAP` reverts the context on unmount: timeline, ScrollTrigger, pin spacer, inline styles.
- `SmoothScroll` removes its ticker callback and destroys Lenis.
- Nothing else in the app touches GSAP, so there are no stray triggers to kill by hand.
