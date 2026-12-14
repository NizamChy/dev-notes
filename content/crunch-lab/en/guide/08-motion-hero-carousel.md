---
title: "Motion: the hero carousel"
summary: "Motion values and springs for mouse parallax, an arc carousel driven by one index, letter flips with AnimatePresence, and swipe without a library."
---

The hero shows 9 bags on an arc. The active one is big in the middle; the background and the rings change to that flavor's colours. It autoplays every 3.2 s.

## One number drives the layout

```tsx
// src/components/Hero.tsx
function offset(i: number, active: number) {
  let d = i - active;
  if (d > N / 2) d -= N;
  if (d < -N / 2) d += N;
  return d;
}
```

`d` is how many steps bag `i` is from the active bag, wrapped around (so the carousel is circular). Every visual value is a formula of `d`:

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

Changing `active` is the only state update. Motion animates each bag from wherever it is to its new target with a spring, so interrupting mid-move (click twice fast) never jumps. That is the main reason to use springs instead of fixed-duration tweens for UI.

## Mouse parallax without re-renders

```tsx
// src/components/Hero.tsx
const mx = useMotionValue(0);
const sx = useSpring(mx, { stiffness: 60, damping: 18 });
const ringX = useTransform(sx, (v) => v * 30);
const tiltY = useTransform(sx, (v) => v * 10);
// on the section:
onPointerMove={(e) => { mx.set(e.clientX / window.innerWidth - 0.5); /* my likewise */ }}
```

- `useMotionValue` holds a value **outside React state**. `.set()` does not re-render the component.
- `useSpring` follows it with lag, `useTransform` maps it (rings move 30 px, the bag group tilts 10°).
- Passed as `style={{ x: ringX }}`, Motion writes the transform straight to the DOM each frame.

Pointer moves fire often; with `useState` the whole carousel would re-render on each one.

## Letter flip on flavor change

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

- `key={flavor.id}`: a new key means "different element", so the old title exits and the new one enters.
- `mode="wait"`: the old title finishes leaving before the new one comes in. No overlap.
- Words are wrapped in `overflow-hidden` spans, so letters slide in from below a "mask".

The progress bar uses the same key trick: `<motion.span key={active} animate={{ width: "100%" }} transition={{ duration: 3.2 }}/>` restarts from 0 every time `active` changes, perfectly in step with the 3.2 s autoplay interval.

## Swipe with plain pointer events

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

A 60 px threshold separates a swipe from a tap. Pointer events cover mouse and touch with one handler. Any manual interaction turns autoplay off: the user took control.
