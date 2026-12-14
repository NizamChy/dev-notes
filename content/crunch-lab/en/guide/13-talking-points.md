---
title: "Interview talking points"
summary: "Points for explaining the project, not a script."
---

> Don't recite. Understand the points, say them in your own words, and open the live site or the code if you can.

## Q1. The project in one minute

- A one-page concept site for a fictional chip brand; built to show motion and interaction skills
- Next.js 16, TypeScript, Tailwind v4, GSAP ScrollTrigger, Lenis, Motion, React Three Fiber, Zustand, Vercel
- 8 sections, each with one motion idea: 3D intro, spring carousel, pinned scroll story, tilt cards, 3-pack builder, swinging drag rail, Q&A, scroll-linked footer
- No backend; the basket is client state, it's clearly labelled a concept

## Q2. Why GSAP and Motion together

- GSAP for the one long scroll-driven story: pin, scrub, a single timeline with exact positions, `onUpdate`
- Motion for everything component-level: hover, drag, springs, enter/exit with `AnimatePresence`, `layoutId`
- Rule: scroll-scrubbed multi-step → GSAP; state-driven UI → Motion

## Q3. Lenis + ScrollTrigger

- One Lenis instance created in a headless `SmoothScroll` component
- `lenis.raf` driven by `gsap.ticker` (one loop), `lenis.on("scroll", ScrollTrigger.update)`
- `lagSmoothing(0)`, `ignoreMobileResize`, cleanup destroys Lenis
- Instance shared through `lib/lenis.ts` for `scrollToId` and for the intro scroll lock

## Q4. The pinned Inside scene

- `useGSAP` with `scope`; reverts the context on unmount (no manual cleanup)
- `pin: true`, `end: "+=450%"`, `scrub: 1`, absolute timeline positions 0 / 2 / 4 / 6
- Two-faced bag with `backface-visibility` for the flip to the nutrition panel
- Burst: function-based x/y per chip, seeded random so SSR and client match, counter written via ref in `onUpdate`

## Q5. 3D intro

- Procedural chip: bend a `RingGeometry` (saddle + ridges), `computeVertexNormals`
- One `InstancedMesh` → one draw call; matrices updated in `useFrame` with a reused `Object3D`
- `next/dynamic` with `ssr: false`; phones get fewer, lower-poly chips and a DPR cap

## Q6. A bug I fixed

- After the intro the page wouldn't scroll: an interval called `lenis.stop()` every 50 ms forever because `Intro` never unmounts
- Fix: stop once when Lenis exists, then clear the interval itself
- Also: duplicate SVG gradient ids → only one chip colour rendered; fixed with shared defs (and `useId` in `Bag`)

## Q7. Performance, and what I'd improve

- Cut what's expensive on phones: blur filters, blend-mode grain, invisible giant ring layers, drop-shadows during 3D rotation
- Per-frame values in motion values / refs, not React state
- Honest gap: reduced motion only covers CSS; next step is `MotionConfig reducedMotion="user"`, `gsap.matchMedia()`, and skipping the 3D intro
