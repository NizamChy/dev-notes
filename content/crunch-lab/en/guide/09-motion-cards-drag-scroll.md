---
title: "Motion: tilt cards, a swinging drag rail, scroll-linked footer"
summary: "Shop cards that tilt toward the pointer, a rail whose bags swing with drag velocity, whileInView reveals, and useScroll in the footer."
---

## Tilt cards (Shop)

```tsx
// src/components/Shop.tsx
const px = useMotionValue(0);
const sx = useSpring(px, { stiffness: 200, damping: 18 });
const rotY = useTransform(sx, [-0.5, 0.5], [-14, 14]);
const rotX = useTransform(sy, [-0.5, 0.5], [12, -12]);
const glareX = useTransform(sx, [-0.5, 0.5], ["0%", "100%"]);

onPointerMove={(e) => {
  const r = ref.current!.getBoundingClientRect();
  px.set((e.clientX - r.left) / r.width - 0.5);
  py.set((e.clientY - r.top) / r.height - 0.5);
}}
onPointerLeave={() => { px.set(0); py.set(0); setPressed(false); }}
```

- Pointer position inside the card becomes -0.5..0.5, then a range map turns it into degrees.
- The card has `transformStyle: "preserve-3d"`; the title has `translateZ(30px)`, the bag `translateZ: 60`. Different depths = real parallax inside the card.
- Glare: a radial gradient whose centre is a CSS variable `--gx`, fed by a motion value. Motion can animate CSS variables, so the highlight follows the cursor.

## Reveal on scroll

```tsx
// src/components/Shop.tsx
initial={{ opacity: 0, y: 80, rotate: index % 2 ? 3 : -3 }}
whileInView={{ opacity: 1, y: 0, rotate: 0 }}
viewport={{ once: true, margin: "-60px" }}
transition={{ duration: 0.8, delay: (index % 5) * 0.07 }}
```

`whileInView` uses IntersectionObserver under the hood. `once: true` so cards don't re-animate when you scroll back up. `index % 5` matches the 5-column grid, so each row staggers left to right. QA and BuildPack use the same pattern (BuildPack animates `clipPath: inset(...)` for a "box opening" reveal).

## The swinging rack (Range)

```tsx
// src/components/Range.tsx
const x = useMotionValue(0);
const vel = useVelocity(x);
const swing = useSpring(useTransform(vel, [-3000, 0, 3000], [22, 0, -22], { clamp: true }), { stiffness: 140, damping: 8 });

<motion.div ref={track} drag="x" dragConstraints={{ left: -limit, right: 0 }} dragElastic={0.08} style={{ x }}>
```

- `drag="x"` makes the rail draggable; `dragConstraints` stops it at the ends. `limit` = `track.scrollWidth - wrap.clientWidth`, measured on mount and on resize.
- `useVelocity(x)` gives drag speed in px/s. It is mapped to a swing angle (fast drag right → bags lean left, like inertia) and passed through a **low-damping spring** (`damping: 8`), so bags keep swinging after you stop.
- Each hanger combines the shared swing with its own hover spring:

```tsx
// src/components/Range.tsx
const local = useSpring(0, { stiffness: 120, damping: 6 });
const rotate = useTransform([swing, local] as MotionValue<number>[], ([a, b]: number[]) => a * (0.8 + (i % 3) * 0.15) + b);
<motion.div style={{ rotate, transformOrigin: "50% -60px" }} />
```

  `transformOrigin` is 60 px **above** the bag, at the hook, so it rotates like a pendulum. `(i % 3) * 0.15` gives each bag a slightly different swing so the row doesn't move as one block.
- Tap a bag: `rotateY` animates to `spin + 360` with a spring, a full turn on the hook.

## Scroll-linked footer

```tsx
// src/components/Footer.tsx
const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
const x = useTransform(scrollYProgress, [0, 1], ["18%", "-14%"]);
const bagY = useTransform(scrollYProgress, [0, 1], [220, -20]);
```

`useScroll` with a `target` gives 0..1 progress from "footer top enters the viewport bottom" to "footer bottom reaches viewport bottom". The giant "STAY CRUNCHY" slides sideways and a bag rises as you reach the end.

Why Motion here and GSAP in Inside? This is a simple 1:1 mapping, no pin, no multi-step timeline. `useScroll` + `useTransform` is a few lines in JSX. Lenis scrolls the real window, so `useScroll` sees the smoothed position without extra wiring.
