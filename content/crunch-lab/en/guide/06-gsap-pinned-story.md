---
title: "GSAP ScrollTrigger: the pinned, scrubbed Inside story"
summary: "useGSAP, a scoped selector, one timeline with pin + scrub, and placing tweens with absolute time positions."
---

The "Inside the bag" section is the core scroll piece. The section sticks to the screen (pin) while you scroll 4.5 screens' worth; that scroll distance drives one timeline (scrub): three text steps, the bag rotating to its back side, then a shake, a flash and a chip explosion.

## Setup

```tsx
// src/components/Inside.tsx
gsap.registerPlugin(ScrollTrigger, useGSAP);

useGSAP(
  () => {
    const q = gsap.utils.selector(root);
    gsap.set(q(".step"), { autoAlpha: 0 });
    gsap.set(q(".step-0"), { autoAlpha: 1 });
    gsap.set(q(".callout"), { autoAlpha: 0, scale: 0.8 });
    gsap.set(q(".fly-chip"), { x: 0, y: 0, scale: 0, autoAlpha: 0 });
    // ... timeline
  },
  { scope: root }
);
```

- **`useGSAP`** (from `@gsap/react`) is a drop-in for `useEffect`/`useLayoutEffect`. Everything created inside is recorded in a `gsap.context()`, and on unmount it calls `context.revert()`: tweens killed, ScrollTriggers killed, pin spacers removed, inline styles restored. No manual cleanup code needed.
- **`gsap.utils.selector(root)`** returns a `q()` that only searches inside `root`. Class names like `.step` can't accidentally match another section.
- **`autoAlpha`** = `opacity` + `visibility`. At 0 it also sets `visibility: hidden`, so invisible callouts don't catch clicks or get read as visible.
- **`gsap.set` first**: define the starting state in JS, so the timeline starts from known values.

## The timeline and its ScrollTrigger

```tsx
// src/components/Inside.tsx
const tl = gsap.timeline({
  defaults: { ease: "power2.inOut" },
  scrollTrigger: {
    trigger: root.current,
    start: "top top",
    end: "+=450%",
    pin: true,
    anticipatePin: 1,
    scrub: 1,
    onUpdate: (self) => { /* chips/sec counter, next section */ },
  },
});
```

| Option | Meaning | Why here |
| --- | --- | --- |
| `start: "top top"` | Begins when the section's top hits the viewport top | The scene should fill the screen first |
| `end: "+=450%"` | Ends 4.5 viewport-heights of scroll later | Enough room for 3 steps + burst without rushing |
| `pin: true` | Section is fixed while the trigger is active; GSAP adds a spacer so content below waits | The scene stays put while scroll "plays" it |
| `scrub: 1` | Timeline progress follows scroll, with 1 s of catch-up smoothing | Scroll back = animation reverses. `1` softens jumps |
| `anticipatePin: 1` | Applies the pin slightly early | Avoids a one-frame jitter when pinning on fast scroll |

With `scrub`, **durations are relative**. The timeline is about 10 "seconds" long (the burst ends near 9.5, plus 0.6 of padding); those seconds are stretched over the 450% scroll. A `duration: 1` tween is roughly a tenth of the scroll.

## Placing tweens by position

```tsx
// src/components/Inside.tsx
tl.fromTo(q(".bag3d"), { rotateY: -40, rotateZ: -18, y: 80, scale: 0.85 }, { rotateY: 0, rotateZ: -12, y: 0, scale: 1, duration: 1 }, 0)
  .to(q(".step-0 .callout"), { autoAlpha: 1, scale: 1, stagger: 0.15, duration: 0.5, ease: "back.out(2)" }, 0.4)

  // -> step 1
  .to(q(".step-0"), { autoAlpha: 0, y: -40, duration: 0.5 }, 2)
  .fromTo(q(".step-1"), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.5 }, 2.4)
  .to(q(".bag3d"), { rotateZ: 10, rotateY: 25, x: "8vw", scale: 1.12, duration: 1.2 }, 2)

  // -> step 2 (flip to back)
  .to(q(".bag3d"), { rotateY: 180 + 18, rotateZ: -6, x: 0, scale: 1.05, duration: 1.4 }, 4)
```

- The last argument (`0`, `2`, `2.4`, `4`) is an **absolute position** on the timeline. Steps sit at 0, 2, 4, then the burst at 6-7.2. Easy to read and easy to retime: move one number.
- Old text leaves at `2`, new text enters at `2.4`: a small gap so they don't overlap.
- `stagger: 0.15` makes callouts pop one after another; `back.out(2)` overshoots a little, so they "pop".

## The two-sided bag

```tsx
// src/components/Inside.tsx
<div className="bag3d ..." style={{ transformStyle: "preserve-3d", willChange: "transform" }}>
  <div style={{ backfaceVisibility: "hidden" }}><Bag flavor={flavor} /></div>
  <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
    <Bag flavor={flavor} side="back" />
  </div>
</div>
```

Classic CSS card flip: two faces, the back one pre-rotated 180°, both with `backface-visibility: hidden`. When GSAP tweens `rotateY` past 90°, the front hides and the nutrition panel shows. Parent has `perspective: 1400` so it looks 3D.
