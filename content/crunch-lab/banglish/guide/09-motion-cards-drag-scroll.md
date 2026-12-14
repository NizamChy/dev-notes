---
title: "Motion: tilt card, dolte thaka drag rail, scroll-linked footer"
summary: "Pointer er dike hele jaoya Shop card, drag velocity te dola rail er bag, whileInView reveal, ar footer e useScroll."
---

## Tilt card (Shop)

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

- Card er bhitore pointer er jayga -0.5..0.5 hoy, tarpor range map seta degree banay.
- Card e `transformStyle: "preserve-3d"`; title e `translateZ(30px)`, bag e `translateZ: 60`. Alada gobhirota = card er bhitore asol parallax.
- Glare: ekta radial gradient jar kendro CSS variable `--gx`, motion value theke ashe. Motion CSS variable animate korte pare, tai alo ta cursor follow kore.

## Scroll e reveal

```tsx
// src/components/Shop.tsx
initial={{ opacity: 0, y: 80, rotate: index % 2 ? 3 : -3 }}
whileInView={{ opacity: 1, y: 0, rotate: 0 }}
viewport={{ once: true, margin: "-60px" }}
transition={{ duration: 0.8, delay: (index % 5) * 0.07 }}
```

`whileInView` bhitore IntersectionObserver use kore. `once: true` tai upore scroll korle card abar animate hoy na. `index % 5` 5-column grid er sathe mile, tai protita row bam theke dane stagger hoy. QA ar BuildPack o ek-i pattern (BuildPack `clipPath: inset(...)` animate kore, "box khola" reveal).

## Dolte thaka rack (Range)

```tsx
// src/components/Range.tsx
const x = useMotionValue(0);
const vel = useVelocity(x);
const swing = useSpring(useTransform(vel, [-3000, 0, 3000], [22, 0, -22], { clamp: true }), { stiffness: 140, damping: 8 });

<motion.div ref={track} drag="x" dragConstraints={{ left: -limit, right: 0 }} dragElastic={0.08} style={{ x }}>
```

- `drag="x"` rail ke drag kora jay; `dragConstraints` dui mathay thamay. `limit` = `track.scrollWidth - wrap.clientWidth`, mount ar resize e mapa.
- `useVelocity(x)` drag er gati dey px/s e. Seta ekta dolar angle e map (druto dane drag → bag bame hele, inertia er moto), tarpor **kom-damping spring** (`damping: 8`), tai thamar poreo bag dolte thake.
- Protita hanger shared swing er sathe nijer hover spring jog kore:

```tsx
// src/components/Range.tsx
const local = useSpring(0, { stiffness: 120, damping: 6 });
const rotate = useTransform([swing, local] as MotionValue<number>[], ([a, b]: number[]) => a * (0.8 + (i % 3) * 0.15) + b);
<motion.div style={{ rotate, transformOrigin: "50% -60px" }} />
```

  `transformOrigin` bag er 60 px **upore**, hook e, tai pendulum er moto ghore. `(i % 3) * 0.15` protita bag ke ektu alada dola dey, puro row ek block hoye nore na.
- Bag e tap: `rotateY` spring diye `spin + 360` e jay, hook e ekta puro ghurni.

## Scroll-linked footer

```tsx
// src/components/Footer.tsx
const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
const x = useTransform(scrollYProgress, [0, 1], ["18%", "-14%"]);
const bagY = useTransform(scrollYProgress, [0, 1], [220, -20]);
```

`target` shoho `useScroll` 0..1 progress dey, "footer er top viewport er niche dhoke" theke "footer er bottom viewport er niche pouchay" porjonto. Boro "STAY CRUNCHY" pashe sore ar ekta bag uthe ashe.

Ekhane Motion ar Inside e GSAP keno? Eta shohoj 1:1 mapping, pin nai, multi-step timeline nai. `useScroll` + `useTransform` JSX e koyek line. Lenis asol window scroll kore, tai `useScroll` alada wiring chara-i smooth position dekhe.
