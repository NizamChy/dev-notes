---
title: "Page structure and the ready flag"
summary: "A server page that renders one client component, the order of sections, and how the intro tells the hero when to start."
---

```tsx
// src/app/page.tsx
import Site from "@/components/Site";

export default function Home() {
  return <Site />;
}
```

`page.tsx` stays a Server Component. `Site.tsx` starts with `"use client"` because almost everything inside uses hooks, refs, and browser APIs. One client boundary at the top is simpler than marking twenty components.

```tsx
// src/components/Site.tsx
export default function Site() {
  const [ready, setReady] = useState(false);
  return (
    <>
      <SmoothScroll />
      <Cursor />
      <Intro onDone={() => setReady(true)} />
      <Nav />
      <main>
        <Hero ready={ready} />
        <Marquee />
        <Inside />
        <Shop />
        <BuildPack />
        <Range />
        <QA />
      </main>
      <Footer />
      <Flyers />
      <Toast />
    </>
  );
}
```

## Things to notice

- **`SmoothScroll` renders `null`.** It is a component only so it can run an effect (create Lenis) and clean it up. A "headless" component.
- **`ready` flag.** The intro covers the screen. If the hero carousel animated in behind it, the user would miss it. So `Intro` calls `onDone` after its exit animation, and only then does `Hero` move bags into place:

```tsx
// src/components/Hero.tsx
animate={
  ready
    ? { x: d * spacing, y: ad * ad * 9 + (d === 0 ? -20 : 0), scale: d === 0 ? 1.55 : 1 - ad * 0.06, /* ... */ }
    : { opacity: 0, y: 300 }
}
```

  Autoplay also waits: `if (!autoplay || !ready) return;`.
- **Overlays sit outside `<main>`**: `Flyers` (bags flying to the basket) and `Toast` are `position: fixed` layers with `pointer-events-none`, so they never block clicks.
- **Section ids** (`flavors`, `inside`, `shop`, `range`, `qa`, `join`) are used by the nav for scroll-to and for the active pill.

## Fonts

```tsx
// src/app/layout.tsx
const anton = Anton({ variable: "--font-anton", weight: "400", subsets: ["latin"] });
```

Four Google fonts through `next/font`, exposed as CSS variables, then mapped in Tailwind v4's `@theme` (`--font-display`, `--font-wide`, ...). `next/font` self-hosts the files, so there is no layout shift from a late font request.
