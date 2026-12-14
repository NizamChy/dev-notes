---
title: "Interview e bolar point"
summary: "Project bujhano r jonno point, mukhostho script na."
---

> Mukhostho bolo na. Point gulo bojho, nijer bhashay bolo, parle live site ba code khule dekhao.

## Q1. Ek minute e project

- Kalponik chips brand er one-page concept site; motion ar interaction skill dekhate banano
- Next.js 16, TypeScript, Tailwind v4, GSAP ScrollTrigger, Lenis, Motion, React Three Fiber, Zustand, Vercel
- 8 ta section, protitay ekta motion idea: 3D intro, spring carousel, pinned scroll story, tilt card, 3-pack builder, dolte thaka drag rail, Q&A, scroll-linked footer
- Backend nai; basket client state, porishkar bhabe concept lekha

## Q2. GSAP ar Motion eksathe keno

- GSAP ekta lomba scroll-driven story r jonno: pin, scrub, nikhut position shoho ekta timeline, `onUpdate`
- Motion component-level shob kichu: hover, drag, spring, `AnimatePresence` diye enter/exit, `layoutId`
- Niyom: scroll-scrubbed multi-step → GSAP; state-driven UI → Motion

## Q3. Lenis + ScrollTrigger

- Headless `SmoothScroll` component e ekta Lenis instance
- `lenis.raf` chole `gsap.ticker` theke (ekta loop), `lenis.on("scroll", ScrollTrigger.update)`
- `lagSmoothing(0)`, `ignoreMobileResize`, cleanup e Lenis destroy
- `lib/lenis.ts` diye instance share, `scrollToId` ar intro scroll lock er jonno

## Q4. Pinned Inside scene

- `scope` shoho `useGSAP`; unmount e context revert (hate cleanup nai)
- `pin: true`, `end: "+=450%"`, `scrub: 1`, absolute timeline position 0 / 2 / 4 / 6
- `backface-visibility` shoho dui-face bag, nutrition panel e flip
- Burst: protita chip e function-based x/y, seeded random tai SSR ar client mile, `onUpdate` e ref diye counter

## Q5. 3D intro

- Procedural chip: `RingGeometry` bakano (saddle + ridge), `computeVertexNormals`
- Ekta `InstancedMesh` → ekta draw call; `useFrame` e bar bar use kora `Object3D` diye matrix update
- `next/dynamic` + `ssr: false`; phone e kom, kom-poly chip ar DPR cap

## Q6. Ekta bug ja fix korechi

- Intro r pore page scroll hoto na: `Intro` kokhono unmount hoy na, tai ekta interval chirokal protita 50 ms e `lenis.stop()` call korto
- Fix: Lenis thakle ekbar stop, tarpor interval nijeke clear kore
- Arekta: duplicate SVG gradient id → chip e shudhu ek rong; shared defs diye fix (ar `Bag` e `useId`)

## Q7. Performance, ar ki bhalo korbo

- Phone e dami jinish bad: blur filter, blend-mode grain, odrishyo boro ring layer, 3D ghorar shomoy drop-shadow
- Per-frame value motion value / ref e, React state e na
- Shot fak: reduced motion shudhu CSS dhore; porer dhap `MotionConfig reducedMotion="user"`, `gsap.matchMedia()`, ar 3D intro skip
