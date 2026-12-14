---
title: "Viva te ki jiggesh korte pare"
summary: "16 ta shombhabbo proshno ar uttor er mul kotha. Flashcard e practice korte paro."
---

| Proshno | Uttor er mul kotha |
| --- | --- |
| GSAP ar Motion duitai keno? | GSAP pinned, scrubbed multi-step scroll story r jonno; Motion state-driven UI, spring, drag, enter/exit |
| `scrub: 1` ki kore? | Timeline progress scroll position follow kore, 1 s smoothing; ulto scroll e ulto chole |
| `pin: true` ki kore? | Trigger cholakalin section fixed rakhe, spacer dey tai porer content opekkha kore |
| Lenis ar ScrollTrigger kivabe sync? | `lenis.on("scroll", ScrollTrigger.update)` + `gsap.ticker` theke `lenis.raf` call |
| `gsap.ticker.lagSmoothing(0)` keno? | Lag smoothing lomba frame er por scroll-linked animation ke asol scroll er pichone fele dito |
| GSAP cleanup kivabe? | `useGSAP` shob kichu `gsap.context()` e rakhe, unmount e `revert()` |
| `autoAlpha` ki? | opacity + visibility; 0 te element `visibility: hidden` o |
| Inside e seeded random keno? | Server ar client e ek-i chip size → hydration mismatch nai |
| Counter ref diye keno lekha? | `onUpdate` protita scroll tick e chole; `setState` protibar section re-render korto |
| InstancedMesh ki? | Ek-i geometry/material onekbar, protita instance er alada matrix, ek draw call e |
| State er bodle `useFrame` keno? | React render er baire protita frame e chole; object bodlao, re-render nai, frame e garbage nai |
| ChipField e `ssr: false` keno? | three.js er `window`/WebGL lage; three.js ke main bundle theke alada o kore |
| Intro r scroll bug ki chilo? | Intro unmount hoy na, tai interval `lenis.stop()` call korte thakto; fix: ekbar stop, nijeke clear |
| Nav e `layoutId` kivabe kaj kore? | Notun element e ek-i `layoutId` → Motion purono element er box theke notun ta te animate kore |
| Rack er bag kivabe dole? | Drag x er `useVelocity` → angle e map → kom-damping spring; `transformOrigin` diye hook e pivot |
| Reduced motion mane? | Shudhu CSS animation/transition; Motion, GSAP, R3F chole. Fix: `MotionConfig`, `gsap.matchMedia`, intro skip |
