---
title: "Motion: hero carousel"
summary: "Mouse parallax er jonno motion value ar spring, ekta index e chola arc carousel, AnimatePresence diye letter flip, ar library chara swipe."
---

Hero te 9 ta bag ekta arc e. Active ta majhkhane boro; background ar ring oi flavor er rong e bodlay. Protita 3.2 s e autoplay.

## Ekta number puro layout chalay

```tsx
// src/components/Hero.tsx
function offset(i: number, active: number) {
  let d = i - active;
  if (d > N / 2) d -= N;
  if (d < -N / 2) d += N;
  return d;
}
```

`d` mane bag `i` active bag theke koto step dure, ghure ashe (tai carousel gol). Protita visual value `d` er ekta formula:

```tsx
// src/components/Hero.tsx
animate={ready ? {
  x: d * spacing,
  y: ad * ad * 9 + (d === 0 ? -20 : 0),   // ad = |d|, squared → an arc
  scale: d === 0 ? 1.55 : 1 - ad * 0.06,
  rotateZ: d * 7,
  rotateY: d * -14,
  opacity: visible ? 1 : 0,
  filter: mobile || d === 0 ? "blur(0px)" : `blur(${Math.max(0, ad - 2) * 1.5}px)`,
} : { opacity: 0, y: 300 }}
transition={{ type: "spring", stiffness: 120, damping: 18, mass: 0.9 }}
```

`active` bodlano-i ekmatro state update. Motion protita bag ke jekhane ache sekhan theke notun target e spring diye ney, tai majhpothe thamale (druto duibar click) kokhono laph dey na. UI te fixed-duration tween er bodle spring use korar mul karon eta.

## Re-render chara mouse parallax

```tsx
// src/components/Hero.tsx
const mx = useMotionValue(0);
const sx = useSpring(mx, { stiffness: 60, damping: 18 });
const ringX = useTransform(sx, (v) => v * 30);
const tiltY = useTransform(sx, (v) => v * 10);
// on the section:
onPointerMove={(e) => { mx.set(e.clientX / window.innerWidth - 0.5); /* my likewise */ }}
```

- `useMotionValue` value rakhe **React state er baire**. `.set()` component re-render kore na.
- `useSpring` eta ke deri kore follow kore, `useTransform` map kore (ring 30 px nore, bag group 10° hele).
- `style={{ x: ringX }}` e dile Motion protita frame e transform sorashori DOM e lekhe.

Pointer move onek ghono ghono ashe; `useState` hole protitay puro carousel re-render hoto.

## Flavor bodlale letter flip

```tsx
// src/components/Hero.tsx
<AnimatePresence mode="wait">
  <motion.h2 key={flavor.id}>
    {/* each letter: */}
    <motion.span
      initial={{ y: "105%", rotateX: -80 }}
      animate={{ y: "0%", rotateX: 0 }}
      exit={{ y: "-105%", rotateX: 80 }}
      transition={{ duration: 0.45, delay: (wi * 4 + ci) * 0.018, ease: [0.22, 1, 0.36, 1] }}
    />
```

- `key={flavor.id}`: notun key mane "onno element", tai purono title ber hoy, notun ta dhoke.
- `mode="wait"`: purono title puro ber howar por notun ta ashe. Overlap nai.
- Shobdo gulo `overflow-hidden` span e, tai letter gulo niche theke ekta "mask" er bhitor diye uthe ashe.

Progress bar o ek-i key trick use kore: `<motion.span key={active} animate={{ width: "100%" }} transition={{ duration: 3.2 }}/>` protibar `active` bodlale 0 theke shuru hoy, 3.2 s autoplay er sathe hubohu tal mile.

## Shadharon pointer event diye swipe

```tsx
// src/components/Hero.tsx
onPointerDown={(e) => (dragStart.current = e.clientX)}
onPointerUp={(e) => {
  if (dragStart.current === null) return;
  const dx = e.clientX - dragStart.current;
  dragStart.current = null;
  if (Math.abs(dx) > 60) { setAutoplay(false); go(dx < 0 ? 1 : -1); }
}}
```

60 px er shima swipe ar tap ke alada kore. Pointer event ek handler e mouse ar touch duitai dhore. User nije kichu korlei autoplay bondho: control ekhon user er hate.
