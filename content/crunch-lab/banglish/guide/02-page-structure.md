---
title: "Page er gothon ar ready flag"
summary: "Ekta server page jeta ekta client component render kore, section er kromo, ar intro kivabe hero ke shuru korte bole."
---

```tsx
// src/app/page.tsx
import Site from "@/components/Site";

export default function Home() {
  return <Site />;
}
```

`page.tsx` Server Component-i thake. `Site.tsx` shuru hoy `"use client"` diye, karon bhitorer prai shob kichu hook, ref ar browser API use kore. Upore ekta client boundary, bish ta component alada kore mark korar cheye shohoj.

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

## Kheyal korar moto

- **`SmoothScroll` `null` return kore.** Eta component shudhu ekta effect chalanor jonno (Lenis banano) ar cleanup korar jonno. Ekta "headless" component.
- **`ready` flag.** Intro puro screen dheke rakhe. Hero carousel jodi pichone animate hoy, user dekhte pabe na. Tai `Intro` exit animation shesh hole `onDone` call kore, tokhon-i `Hero` bag gulo jaygay ane:

```tsx
// src/components/Hero.tsx
animate={
  ready
    ? { x: d * spacing, y: ad * ad * 9 + (d === 0 ? -20 : 0), scale: d === 0 ? 1.55 : 1 - ad * 0.06, /* ... */ }
    : { opacity: 0, y: 300 }
}
```

  Autoplay o opekkha kore: `if (!autoplay || !ready) return;`.
- **Overlay gulo `<main>` er baire**: `Flyers` (basket e urte thaka bag) ar `Toast` holo `position: fixed` layer, `pointer-events-none` shoho, tai kokhono click atkay na.
- **Section id** (`flavors`, `inside`, `shop`, `range`, `qa`, `join`) nav scroll-to ar active pill er jonno use kore.

## Font

```tsx
// src/app/layout.tsx
const anton = Anton({ variable: "--font-anton", weight: "400", subsets: ["latin"] });
```

Char ta Google font `next/font` diye, CSS variable hishebe, tarpor Tailwind v4 er `@theme` e map kora (`--font-display`, `--font-wide`, ...). `next/font` file gulo nijei host kore, tai deri te font ashar karone layout shift hoy na.
