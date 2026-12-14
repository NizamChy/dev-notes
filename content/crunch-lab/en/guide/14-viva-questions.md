---
title: "Possible viva questions"
summary: "16 likely questions with the core of each answer. Practise them with the flashcards."
---

| Question | Core of the answer |
| --- | --- |
| Why both GSAP and Motion? | GSAP for the pinned, scrubbed multi-step scroll story; Motion for state-driven UI, springs, drag, enter/exit |
| What does `scrub: 1` do? | Timeline progress follows scroll position, with 1 s of smoothing; scrolling back reverses it |
| What does `pin: true` do? | Fixes the section while the trigger is active and adds a spacer so following content waits |
| How are Lenis and ScrollTrigger synced? | `lenis.on("scroll", ScrollTrigger.update)` + `lenis.raf` called from `gsap.ticker` |
| Why `gsap.ticker.lagSmoothing(0)`? | Lag smoothing would make scroll-linked animation fall behind the real scroll after a long frame |
| How is GSAP cleaned up? | `useGSAP` records everything in a `gsap.context()` and calls `revert()` on unmount |
| What is `autoAlpha`? | opacity + visibility; at 0 the element is `visibility: hidden` too |
| Why a seeded random in Inside? | Same chip sizes on server and client → no hydration mismatch |
| Why write the counter with a ref? | `onUpdate` runs every scroll tick; `setState` would re-render the section each time |
| What is an InstancedMesh? | Same geometry/material drawn many times with per-instance matrices, in one draw call |
| Why `useFrame` instead of state? | Runs every frame outside React render; mutate objects, no re-renders, no garbage per frame |
| Why `ssr: false` for ChipField? | three.js needs `window`/WebGL; also code-splits three.js out of the main bundle |
| What was the intro scroll bug? | Interval kept calling `lenis.stop()` because Intro never unmounts; fix: stop once, clear itself |
| How does `layoutId` work in the nav? | Same `layoutId` on a new element → Motion animates from the old element's box to the new one |
| How do the rack bags swing? | `useVelocity` of the drag x → mapped to an angle → low-damping spring; pivot at the hook via `transformOrigin` |
| Does it respect reduced motion? | CSS animations/transitions only; Motion, GSAP and R3F still run. Fix: `MotionConfig`, `gsap.matchMedia`, skip intro |
