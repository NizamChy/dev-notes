---
title: "GSAP burst: function value, onUpdate counter, seeded random"
summary: "Pinned story er shesher biskoron, sorashori DOM e lekha live counter, ar random number keno seeded."
---

## Kapa, flash, biskoron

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

- **Kapa**: chhoto tween (`0.05`), `repeat: 7, yoyo: true` diye age-pichhe jay. `x: "+=6"` ekhonkar x er apekkhik.
- **Flash**: puro screen er cream layer 0.9 opacity te, abar fire. Bag theke chips e jaoyar "kata" ta lukay.
- **Function-based value**: `x: (i) => ...` protita target er jonno tar index diye ekbar call hoy. Ekta tween e 70 ta chip 70 dike jay.
- **`stagger: 0.004`**: protita chip e khub chhoto deri, tai burst chhoray, ek shathe flat pop na.
- **`.to({}, { duration: 0.6 })`**: ekta dummy object e khali tween. Sheshe faka shomoy jog kore, tai pin chharar age shesh hoye jaoya burst kichukkhon screen e thake.

## Live counter, React state chara

```tsx
// src/components/Inside.tsx
onUpdate: (self) => {
  const p = gsap.utils.clamp(0, 1, (self.progress - 0.72) / 0.28);
  if (speedRef.current) speedRef.current.textContent = (p * 60).toFixed(1);
},
```

- `onUpdate` protita scroll update e chole. `self.progress` puro trigger e 0..1.
- Hishab ta shesh 28% (burst) ke 0..1 e map kore, tai "chips / sec" shudhu biskoron er shomoy 0 → 60 hoy.
- Ref diye `textContent` lekhe. Ekhane `setState` dile protita scroll tick e puro section re-render hoto. Per-frame value er jonno DOM e sorashori lekha GSAP er shadharon niyom.

## Seeded random keno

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

Chip `<div>` gular size HTML e thake. Next.js e client component o server e pre-render hoy. `Math.random()` dile server HTML ar client er prothom render e alada size → hydration mismatch warning. Seeded generator (Park-Miller LCG, gunok 16807) duidikei ek-i "random" list dey.

## Ekta gradient id bug, jeta fix hoyeche

Burst er chip gulo chhoto SVG, `url(#ins-chip-a)` diye bhora. Age protita chip nijer `<radialGradient>` declare korto ek-i id diye. Ek document e duplicate id: browser prothom ta nay, tai dui nombor rong kokhono dekhato na. Fix e gradient gulo ekbar-i ekta lukano SVG e:

```tsx
// src/components/Inside.tsx
/** Shared gradients, defined once (each chip used to redeclare the same id, so only the first colour ever rendered). */
function ChipDefs() { /* <svg width="0" height="0"> with ins-chip-a and ins-chip-b */ }
```

Bar bar use hoya `Bag.tsx` ek-i shomossha onno bhabe shamlay: `useId()` diye protita bag instance er gradient id alada.

## Cleanup ek nojore

- `useGSAP` unmount e context revert kore: timeline, ScrollTrigger, pin spacer, inline style.
- `SmoothScroll` ticker callback shoray ar Lenis destroy kore.
- App er ar kothao GSAP nai, tai hate kill korar moto kono trigger pore thake na.
