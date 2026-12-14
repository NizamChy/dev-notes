---
title: "Page-এর গঠন আর ready flag"
summary: "একটা server page যেটা একটা client component render করে, section-এর ক্রম, আর intro কীভাবে hero কে শুরু করতে বলে।"
---

```tsx
// src/app/page.tsx
import Site from "@/components/Site";

export default function Home() {
  return <Site />;
}
```

`page.tsx` Server Component-ই থাকে। `Site.tsx` শুরু হয় `"use client"` দিয়ে, কারণ ভেতরের প্রায় সবকিছু hook, ref আর browser API use করে। উপরে একটা client boundary, বিশটা component আলাদা করে mark করার চেয়ে সহজ।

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

## খেয়াল করার মতো

- **`SmoothScroll` `null` return করে।** এটা component শুধু একটা effect চালানোর জন্য (Lenis বানানো) আর cleanup করার জন্য। একটা "headless" component।
- **`ready` flag।** Intro পুরো screen ঢেকে রাখে। Hero carousel যদি পেছনে animate হয়, user দেখতে পাবে না। তাই `Intro` exit animation শেষ হলে `onDone` call করে, তখনই `Hero` bag গুলো জায়গায় আনে:

```tsx
// src/components/Hero.tsx
animate={
  ready
    ? { x: d * spacing, y: ad * ad * 9 + (d === 0 ? -20 : 0), scale: d === 0 ? 1.55 : 1 - ad * 0.06, /* ... */ }
    : { opacity: 0, y: 300 }
}
```

  Autoplay-ও অপেক্ষা করে: `if (!autoplay || !ready) return;`।
- **Overlay গুলো `<main>`-এর বাইরে**: `Flyers` (basket-এ উড়ন্ত bag) আর `Toast` হলো `position: fixed` layer, `pointer-events-none` সহ, তাই কখনো click আটকায় না।
- **Section id** (`flavors`, `inside`, `shop`, `range`, `qa`, `join`) nav-এর scroll-to আর active pill-এর জন্য use হয়।

## Font

```tsx
// src/app/layout.tsx
const anton = Anton({ variable: "--font-anton", weight: "400", subsets: ["latin"] });
```

চারটা Google font `next/font` দিয়ে, CSS variable হিসেবে, তারপর Tailwind v4-এর `@theme`-এ map করা (`--font-display`, `--font-wide`, ...)। `next/font` file গুলো নিজেই host করে, তাই দেরিতে font আসার কারণে layout shift হয় না।
