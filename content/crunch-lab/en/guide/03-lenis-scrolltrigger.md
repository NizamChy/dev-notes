---
title: "Lenis smooth scroll synced with ScrollTrigger"
summary: "One Lenis instance driven by the GSAP ticker, ScrollTrigger updated on every Lenis scroll, and a shared getter for scroll-to links."
---

```tsx
// src/components/SmoothScroll.tsx
gsap.registerPlugin(ScrollTrigger);
// mobile browsers resize the viewport when the address bar shows/hides; refreshing on that makes pinned sections jump
ScrollTrigger.config({ ignoreMobileResize: true });

export default function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, []);
  return null;
}
```

## Line by line, and why

- **`lerp: 0.09`**: each frame Lenis moves roughly 9% of the way to the target scroll. Smaller = smoother but more "floaty".
- **`lenis.on("scroll", ScrollTrigger.update)`**: Lenis changes the real scroll position, but on its own schedule. This line tells ScrollTrigger "re-check now", so pinned sections and scrub stay in step with the smoothed position.
- **`gsap.ticker.add(tick)`**: Lenis needs `raf(time)` called every frame. Instead of a separate `requestAnimationFrame` loop, it runs on GSAP's ticker. One loop for both, so Lenis and the GSAP timeline update in the same frame. The ticker gives seconds; Lenis wants ms, hence `* 1000`.
- **`lagSmoothing(0)`**: GSAP normally "smooths over" a long frame (e.g. a tab switch) by pretending less time passed. With scroll-linked animation that makes the scene lag behind the scrollbar. `0` turns it off.
- **Cleanup**: remove the ticker callback, `destroy()` Lenis, clear the shared reference. Without it, React Strict Mode (effects run twice in dev) would leave two Lenis instances fighting.
- **`ignoreMobileResize`**: on phones the address bar hides on scroll, the viewport height changes, and ScrollTrigger would recalculate every pin. That shows up as a jump.

## Sharing the instance

```ts
// src/lib/lenis.ts
let instance: Lenis | null = null;
export const setLenis = (l: Lenis | null) => (instance = l);
export const getLenis = () => instance;

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const l = getLenis();
  if (l) l.scrollTo(el, { offset: 0, duration: 1.4 });
  else el.scrollIntoView({ behavior: "smooth" });
}
```

A module-level variable, not React context. Nav, Hero, and Footer just import `scrollToId`. If Lenis isn't up yet, it falls back to native smooth scroll.

## CSS Lenis needs

```css
/* src/app/globals.css */
html.lenis, html.lenis body { height: auto; }
.lenis.lenis-smooth { scroll-behavior: auto !important; }
.lenis.lenis-stopped { overflow: hidden; }
```

`scroll-behavior: smooth` from CSS would fight Lenis (two smoothings). `lenis-stopped` is what makes `lenis.stop()` actually lock the page, which the intro uses.
