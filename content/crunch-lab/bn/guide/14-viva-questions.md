---
title: "Viva-তে কী জিজ্ঞেস করতে পারে"
summary: "১৬টা সম্ভাব্য প্রশ্ন আর উত্তরের মূল কথা। Flashcard-এ practice করতে পারো।"
---

| প্রশ্ন | উত্তরের মূল কথা |
| --- | --- |
| GSAP আর Motion দুটোই কেন? | GSAP pinned, scrubbed multi-step scroll story-র জন্য; Motion state-driven UI, spring, drag, enter/exit |
| `scrub: 1` কী করে? | Timeline progress scroll position follow করে, 1 s smoothing; উল্টো scroll-এ উল্টো চলে |
| `pin: true` কী করে? | Trigger চলাকালীন section fixed রাখে, spacer দেয় তাই পরের content অপেক্ষা করে |
| Lenis আর ScrollTrigger কীভাবে sync? | `lenis.on("scroll", ScrollTrigger.update)` + `gsap.ticker` থেকে `lenis.raf` call |
| `gsap.ticker.lagSmoothing(0)` কেন? | Lag smoothing লম্বা frame-এর পর scroll-linked animation কে আসল scroll-এর পেছনে ফেলে দিত |
| GSAP cleanup কীভাবে? | `useGSAP` সবকিছু `gsap.context()`-এ রাখে, unmount-এ `revert()` |
| `autoAlpha` কী? | opacity + visibility; 0-তে element `visibility: hidden`-ও |
| Inside-এ seeded random কেন? | Server আর client-এ একই chip size → hydration mismatch নেই |
| Counter ref দিয়ে কেন লেখা? | `onUpdate` প্রতিটা scroll tick-এ চলে; `setState` প্রতিবার section re-render করত |
| InstancedMesh কী? | একই geometry/material অনেকবার, প্রতিটা instance-এর আলাদা matrix, এক draw call-এ |
| State-এর বদলে `useFrame` কেন? | React render-এর বাইরে প্রতি frame-এ চলে; object বদলাও, re-render নেই, frame-এ garbage নেই |
| ChipField-এ `ssr: false` কেন? | three.js-এর `window`/WebGL লাগে; three.js কে main bundle থেকে আলাদাও করে |
| Intro-র scroll bug কী ছিল? | Intro unmount হয় না, তাই interval `lenis.stop()` call করতে থাকত; fix: একবার stop, নিজেকে clear |
| Nav-এ `layoutId` কীভাবে কাজ করে? | নতুন element-এ একই `layoutId` → Motion পুরনো element-এর box থেকে নতুনটায় animate করে |
| Rack-এর bag কীভাবে দোলে? | Drag x-এর `useVelocity` → angle-এ map → কম-damping spring; `transformOrigin` দিয়ে hook-এ pivot |
| Reduced motion মানে? | শুধু CSS animation/transition; Motion, GSAP, R3F চলে। Fix: `MotionConfig`, `gsap.matchMedia`, intro skip |
