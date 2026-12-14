---
title: "Performance on phones, and reduced motion"
summary: "What was cut on small screens and why, cheap shadows instead of filters, and what prefers-reduced-motion does (and doesn't) cover."
---

A page this animated is easy to make janky on phones. Two commits ("Quality pass" and "Smoother mobile performance") were mostly about this. The rule: **transform and opacity are cheap; filters, blend modes and huge layers are not.**

## What changed and why

| Change | Where | Why it helps |
| --- | --- | --- |
| Render rings 3-6 only (3 outer rings dropped) | `Hero.tsx` | Ring 3 already covers the viewport, so the bigger ones were invisible GPU layers |
| No idle ring pulse on phones | `Hero.tsx` | A scaling layer of 100+ vmax re-composites every frame |
| No animated blur on side bags on phones | `Hero.tsx` | `filter: blur` re-rasterizes on each frame |
| Hide bags more than 2 steps away on phones | `Hero.tsx` | They are off-screen anyway |
| 28 burst chips, no blur on phones (70 on desktop) | `Inside.tsx` | 70 blurred layers stuttered during the scrubbed burst |
| Floor shadow div instead of `drop-shadow` on the 3D bag | `Inside.tsx` | `drop-shadow` is redrawn every frame the bag rotates |
| `will-change: transform` on the bag and chips | `Inside.tsx` | Promotes them to their own layer before the animation starts |
| Grain overlay off, one lighter bag shadow | `globals.css` | `mix-blend-mode: overlay` over animated sections is expensive |
| Fewer, lower-poly 3D chips, DPR cap, no AA | `ChipField.tsx` | Fewer pixels and vertices for the GPU |
| `ScrollTrigger.config({ ignoreMobileResize: true })`, `anticipatePin` | `SmoothScroll.tsx`, `Inside.tsx` | Pins don't jump when the address bar shows/hides |

```tsx
// src/components/Inside.tsx
// phones: 28 chips and no blur filters (70 blurred layers stutter during the scrubbed burst)
className={`fly-chip absolute will-change-transform ${i >= 28 ? "max-md:hidden" : ""} ${c.blur ? "md:[filter:blur(var(--b))]" : ""}`}
```

```css
/* src/app/globals.css */
/* Phones: blend-mode grain over animated sections and stacked drop-shadows are the main jank sources */
@media (max-width: 767px), (pointer: coarse) {
  .grain::after { display: none; }
  .bag-shadow { filter: drop-shadow(0 14px 12px rgba(0,0,0,0.3)); }
}
```

Note the media query: `(max-width: 767px), (pointer: coarse)`. Width alone misses tablets and big phones in landscape; `pointer: coarse` catches touch devices. `ChipField` uses the same query in JS.

## Other cheap choices

- The 3D chips move in `useFrame` without React renders (see section 5).
- Per-frame values (parallax, counter) go through motion values or refs, never `useState`.
- The marquee is a pure CSS keyframe (`translateX(-50%)` on a doubled list), not JS.
- The intro scene is code-split with `next/dynamic` + `ssr: false`.
- Mobile horizontal scroll from the tilted marquee was fixed with `overflow-x-clip` (clip, not hidden, so the vertical tilt isn't cut off).

## Reduced motion: what's actually there

```css
/* src/app/globals.css */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
}
```

Be honest about the scope in an interview. This rule stops **CSS** animations and transitions: the floating bag, the marquee, Tailwind hover transitions. It does **not** affect:

- Motion's JS animations (springs, carousel, flying bags),
- the GSAP scrubbed timeline (it follows scroll, so it's user-driven, but the burst is still intense),
- the React Three Fiber intro.

The README roadmap lists "skip the R3F intro on `prefers-reduced-motion`" as not done yet. Ways to finish it:

- Wrap the app in `<MotionConfig reducedMotion="user">` so Motion drops transform animations for those users.
- Use `gsap.matchMedia()` to build the Inside timeline only under `(prefers-reduced-motion: no-preference)` and show a static version otherwise.
- Skip `ChipField` (or close the intro immediately) when the query matches.
