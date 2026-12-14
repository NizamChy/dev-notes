---
title: "Interview-এ বলার point"
summary: "Project বোঝানোর জন্য point, মুখস্থ script না।"
---

> মুখস্থ বলো না। Point গুলো বোঝো, নিজের ভাষায় বলো, পারলে live site বা code খুলে দেখাও।

## Q1. এক মিনিটে project

- কাল্পনিক chips brand-এর one-page concept site; motion আর interaction skill দেখাতে বানানো
- Next.js 16, TypeScript, Tailwind v4, GSAP ScrollTrigger, Lenis, Motion, React Three Fiber, Zustand, Vercel
- 8টা section, প্রতিটায় একটা motion idea: 3D intro, spring carousel, pinned scroll story, tilt card, 3-pack builder, দুলতে থাকা drag rail, Q&A, scroll-linked footer
- Backend নেই; basket client state, পরিষ্কারভাবে concept লেখা

## Q2. GSAP আর Motion একসাথে কেন

- GSAP একটা লম্বা scroll-driven story-র জন্য: pin, scrub, নিখুঁত position সহ একটা timeline, `onUpdate`
- Motion component-level সবকিছু: hover, drag, spring, `AnimatePresence` দিয়ে enter/exit, `layoutId`
- নিয়ম: scroll-scrubbed multi-step → GSAP; state-driven UI → Motion

## Q3. Lenis + ScrollTrigger

- Headless `SmoothScroll` component-এ একটা Lenis instance
- `lenis.raf` চলে `gsap.ticker` থেকে (একটা loop), `lenis.on("scroll", ScrollTrigger.update)`
- `lagSmoothing(0)`, `ignoreMobileResize`, cleanup-এ Lenis destroy
- `lib/lenis.ts` দিয়ে instance share, `scrollToId` আর intro scroll lock-এর জন্য

## Q4. Pinned Inside scene

- `scope` সহ `useGSAP`; unmount-এ context revert (হাতে cleanup নেই)
- `pin: true`, `end: "+=450%"`, `scrub: 1`, absolute timeline position 0 / 2 / 4 / 6
- `backface-visibility` সহ দুই-face bag, nutrition panel-এ flip
- Burst: প্রতিটা chip-এ function-based x/y, seeded random তাই SSR আর client মেলে, `onUpdate`-এ ref দিয়ে counter

## Q5. 3D intro

- Procedural chip: `RingGeometry` বাঁকানো (saddle + ridge), `computeVertexNormals`
- একটা `InstancedMesh` → একটা draw call; `useFrame`-এ বারবার use করা `Object3D` দিয়ে matrix update
- `next/dynamic` + `ssr: false`; phone-এ কম, কম-poly chip আর DPR cap

## Q6. একটা bug যা fix করেছি

- Intro-র পরে page scroll হতো না: `Intro` কখনো unmount হয় না, তাই একটা interval চিরকাল প্রতি 50 ms-এ `lenis.stop()` call করত
- Fix: Lenis থাকলে একবার stop, তারপর interval নিজেকে clear করে
- আরেকটা: duplicate SVG gradient id → chip-এ শুধু এক রং; shared defs দিয়ে fix (আর `Bag`-এ `useId`)

## Q7. Performance, আর কী ভালো করব

- Phone-এ দামি জিনিস বাদ: blur filter, blend-mode grain, অদৃশ্য বড় ring layer, 3D ঘোরার সময় drop-shadow
- Per-frame value motion value / ref-এ, React state-এ না
- সৎ ফাঁক: reduced motion শুধু CSS ধরে; পরের ধাপ `MotionConfig reducedMotion="user"`, `gsap.matchMedia()`, আর 3D intro skip
