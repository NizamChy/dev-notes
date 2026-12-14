---
title: "Lenis smooth scroll আর ScrollTrigger-এর sync"
summary: "GSAP ticker দিয়ে চালানো একটা Lenis instance, প্রতিটা Lenis scroll-এ ScrollTrigger update, আর scroll-to link-এর জন্য একটা shared getter।"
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

## Line ধরে, আর কেন

- **`lerp: 0.09`**: প্রতিটা frame-এ Lenis target scroll-এর দিকে মোটামুটি 9% এগোয়। কম = বেশি smooth, কিন্তু বেশি "ভাসা ভাসা"।
- **`lenis.on("scroll", ScrollTrigger.update)`**: Lenis আসল scroll position বদলায়, কিন্তু নিজের সময়সূচিতে। এই line ScrollTrigger কে বলে "এখন আবার check করো", তাই pinned section আর scrub smooth position-এর সাথে তাল মেলায়।
- **`gsap.ticker.add(tick)`**: Lenis-এর প্রতি frame-এ `raf(time)` call লাগে। আলাদা `requestAnimationFrame` loop না বানিয়ে এটা GSAP-এর ticker-এ চলে। দুজনের জন্য একটা loop, তাই Lenis আর GSAP timeline একই frame-এ update হয়। Ticker second দেয়; Lenis চায় ms, তাই `* 1000`।
- **`lagSmoothing(0)`**: লম্বা frame-এর পর (যেমন tab switch) GSAP সাধারণত ভান করে কম সময় গেছে। Scroll-linked animation-এ এটা scene কে scrollbar-এর পেছনে ফেলে দেয়। `0` এটা বন্ধ করে।
- **Cleanup**: ticker callback সরানো, Lenis `destroy()`, shared reference খালি। না করলে React Strict Mode (dev-এ effect দুইবার চলে) দুইটা Lenis রেখে দিত, তারা ঝগড়া করত।
- **`ignoreMobileResize`**: phone-এ scroll করলে address bar লুকায়, viewport-এর উচ্চতা বদলায়, আর ScrollTrigger প্রতিটা pin আবার হিসাব করত। সেটা লাফ হিসেবে দেখা যায়।

## Instance share করা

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

Module-level variable, React context না। Nav, Hero, Footer শুধু `scrollToId` import করে। Lenis এখনো না থাকলে native smooth scroll-এ ফিরে যায়।

## Lenis-এর দরকারি CSS

```css
/* src/app/globals.css */
html.lenis, html.lenis body { height: auto; }
.lenis.lenis-smooth { scroll-behavior: auto !important; }
.lenis.lenis-stopped { overflow: hidden; }
```

CSS-এর `scroll-behavior: smooth` Lenis-এর সাথে ঝগড়া করত (দুইবার smooth)। `lenis-stopped`-এর কারণেই `lenis.stop()` আসলেই page lock করে, যেটা intro use করে।
