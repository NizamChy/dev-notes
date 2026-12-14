---
title: "Motion: tilt card, দুলতে থাকা drag rail, scroll-linked footer"
summary: "Pointer-এর দিকে হেলে যাওয়া Shop card, drag velocity-তে দোলা rail-এর bag, whileInView reveal, আর footer-এ useScroll।"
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

- Card-এর ভেতরে pointer-এর জায়গা -0.5..0.5 হয়, তারপর range map সেটাকে degree বানায়।
- Card-এ `transformStyle: "preserve-3d"`; title-এ `translateZ(30px)`, bag-এ `translateZ: 60`। আলাদা গভীরতা = card-এর ভেতরে আসল parallax।
- Glare: একটা radial gradient যার কেন্দ্র CSS variable `--gx`, motion value থেকে আসে। Motion CSS variable animate করতে পারে, তাই আলোটা cursor follow করে।

## Scroll-এ reveal

```tsx
// src/components/Shop.tsx
initial={{ opacity: 0, y: 80, rotate: index % 2 ? 3 : -3 }}
whileInView={{ opacity: 1, y: 0, rotate: 0 }}
viewport={{ once: true, margin: "-60px" }}
transition={{ duration: 0.8, delay: (index % 5) * 0.07 }}
```

`whileInView` ভেতরে IntersectionObserver use করে। `once: true` তাই উপরে scroll করলে card আবার animate হয় না। `index % 5` 5-column grid-এর সাথে মেলে, তাই প্রতিটা row বাম থেকে ডানে stagger হয়। QA আর BuildPack-ও একই pattern (BuildPack `clipPath: inset(...)` animate করে, "box খোলা" reveal)।

## দুলতে থাকা rack (Range)

```tsx
// src/components/Range.tsx
const x = useMotionValue(0);
const vel = useVelocity(x);
const swing = useSpring(useTransform(vel, [-3000, 0, 3000], [22, 0, -22], { clamp: true }), { stiffness: 140, damping: 8 });

<motion.div ref={track} drag="x" dragConstraints={{ left: -limit, right: 0 }} dragElastic={0.08} style={{ x }}>
```

- `drag="x"` rail কে drag করা যায়; `dragConstraints` দুই মাথায় থামায়। `limit` = `track.scrollWidth - wrap.clientWidth`, mount আর resize-এ মাপা।
- `useVelocity(x)` drag-এর গতি দেয় px/s-এ। সেটা একটা দোলার angle-এ map (দ্রুত ডানে drag → bag বামে হেলে, inertia-র মতো), তারপর **কম-damping spring** (`damping: 8`), তাই থামার পরেও bag দুলতে থাকে।
- প্রতিটা hanger shared swing-এর সাথে নিজের hover spring যোগ করে:

```tsx
// src/components/Range.tsx
const local = useSpring(0, { stiffness: 120, damping: 6 });
const rotate = useTransform([swing, local] as MotionValue<number>[], ([a, b]: number[]) => a * (0.8 + (i % 3) * 0.15) + b);
<motion.div style={{ rotate, transformOrigin: "50% -60px" }} />
```

  `transformOrigin` bag-এর 60 px **উপরে**, hook-এ, তাই pendulum-এর মতো ঘোরে। `(i % 3) * 0.15` প্রতিটা bag কে একটু আলাদা দোলা দেয়, পুরো row এক block হয়ে নড়ে না।
- Bag-এ tap: `rotateY` spring দিয়ে `spin + 360`-এ যায়, hook-এ একটা পুরো ঘূর্ণি।

## Scroll-linked footer

```tsx
// src/components/Footer.tsx
const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
const x = useTransform(scrollYProgress, [0, 1], ["18%", "-14%"]);
const bagY = useTransform(scrollYProgress, [0, 1], [220, -20]);
```

`target` সহ `useScroll` 0..1 progress দেয়, "footer-এর top viewport-এর নিচে ঢোকে" থেকে "footer-এর bottom viewport-এর নিচে পৌঁছায়" পর্যন্ত। বড় "STAY CRUNCHY" পাশে সরে আর একটা bag উঠে আসে।

এখানে Motion আর Inside-এ GSAP কেন? এটা সহজ 1:1 mapping, pin নেই, multi-step timeline নেই। `useScroll` + `useTransform` JSX-এ কয়েক line। Lenis আসল window scroll করে, তাই `useScroll` আলাদা wiring ছাড়াই smooth position দেখে।
