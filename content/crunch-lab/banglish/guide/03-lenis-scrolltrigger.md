---
title: "Lenis smooth scroll ar ScrollTrigger er sync"
summary: "GSAP ticker diye chalano ekta Lenis instance, protita Lenis scroll e ScrollTrigger update, ar scroll-to link er jonno ekta shared getter."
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

## Line dhore, ar keno

- **`lerp: 0.09`**: protita frame e Lenis target scroll er dike mota-muti 9% agay. Kom = beshi smooth, kintu beshi "bhasha bhasha".
- **`lenis.on("scroll", ScrollTrigger.update)`**: Lenis asol scroll position bodlay, kintu nijer shomoy-suchi te. Ei line ScrollTrigger ke bole "ekhon abar check koro", tai pinned section ar scrub smooth position er sathe tal milay.
- **`gsap.ticker.add(tick)`**: Lenis er protita frame e `raf(time)` call lage. Alada `requestAnimationFrame` loop na baniye eta GSAP er ticker e chole. Duijoner jonno ekta loop, tai Lenis ar GSAP timeline ek-i frame e update hoy. Ticker second dey; Lenis chay ms, tai `* 1000`.
- **`lagSmoothing(0)`**: lomba frame er por (jemon tab switch) GSAP shadharonoto bhan kore kom shomoy geche. Scroll-linked animation e eta scene ke scrollbar er pichone fele dey. `0` eta bondho kore.
- **Cleanup**: ticker callback shorano, Lenis `destroy()`, shared reference khali. Na korle React Strict Mode (dev e effect duibar chole) duita Lenis rekhe dito, ara jhogra korto.
- **`ignoreMobileResize`**: phone e scroll korle address bar lukay, viewport er uchchota bodlay, ar ScrollTrigger protita pin abar hishab korto. Seta laph hishebe dekha jay.

## Instance share kora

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

Module-level variable, React context na. Nav, Hero, Footer shudhu `scrollToId` import kore. Lenis ekhono na thakle native smooth scroll e fire jay.

## Lenis er dorkari CSS

```css
/* src/app/globals.css */
html.lenis, html.lenis body { height: auto; }
.lenis.lenis-smooth { scroll-behavior: auto !important; }
.lenis.lenis-stopped { overflow: hidden; }
```

CSS er `scroll-behavior: smooth` Lenis er sathe jhogra korto (duibar smooth). `lenis-stopped` er karone-i `lenis.stop()` asholei page lock kore, jeta intro use kore.
