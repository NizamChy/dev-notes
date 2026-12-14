---
title: "Project টা কী, আর চারটা animation tool কেন"
summary: "একটা কাল্পনিক chips brand-এর one-page concept site। Stack, section-এর list, আর কোন tool কোন কাজ করে।"
---

Crunch Lab একটা **design concept**: একটা কাল্পনিক potato-chip brand-এর single-page website। এটা আসল দোকান না, কোনো টাকা কাটা হয় না। উদ্দেশ্য ছিল motion-এর skill দেখানো, তাই প্রতিটা section-এর নিজের একটা animation idea আছে।

Stack: Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS v4, GSAP + ScrollTrigger (`@gsap/react` দিয়ে), Lenis, Motion, React Three Fiber + three.js, Zustand। Host Vercel-এ।

## Section গুলো, উপর থেকে নিচে

| # | Section | Component | মূল idea |
| --- | --- | --- | --- |
| 1 | Intro | `Intro.tsx` + `ChipField.tsx` | 3D chips পড়ে, loader counter, গোল clip-path wipe |
| 2 | Flavors | `Hero.tsx` | Bag-এর spring carousel, ring-এর রং বদলায়, letter উল্টে যায় |
| 3 | Inside | `Inside.tsx` | GSAP pinned scroll story, bag ঘোরে, তারপর chips হয়ে ফেটে যায় |
| 4 | Grab a bag | `Shop.tsx` | 3D tilt card, "+" চাপলে bag basket-এ উড়ে যায় |
| 5 | 3-pack | `BuildPack.tsx` | Clip-path reveal, ৩টা bag বাছাই, দাম live update |
| 6 | Range | `Range.tsx` | Drag করা যায় এমন rail, bag গুলো velocity অনুযায়ী দোলে |
| 7 | Q&A | `QA.tsx` | Letter reveal + accordion |
| 8 | Footer | `Footer.tsx` | Scroll-এর সাথে "STAY CRUNCHY" লেখা + newsletter form |

## একটা library না, কেন অনেকগুলো

প্রতিটা tool তার সবচেয়ে শক্ত জায়গায়:

| কাজ | Tool | কেন এটা |
| --- | --- | --- |
| Scroll position-এর সাথে বাঁধা লম্বা story | GSAP ScrollTrigger | Pin + scrub + একটা timeline-এ নিখুঁত position |
| Smooth wheel scroll | Lenis | হালকা, আর GSAP ticker দিয়ে চালানো যায় |
| UI state, hover, drag, enter/exit | Motion | JSX-এ declarative prop, spring, `AnimatePresence`, `drag` |
| আসল 3D chips | React Three Fiber | three.js কে React component হিসেবে, `useFrame` প্রতি frame-এ |
| Share করা state (basket, sound, উড়ন্ত bag) | Zustand | ছোট store, provider লাগে না |

GSAP শুধু **একটা** component-এ (`Inside.tsx`)। বাকি সব Motion। তাই "scroll-driven" logic এক জায়গায় থাকে।

## Folder

```text
src/
├─ app/          layout (fonts), globals.css, page.tsx, icon.svg, apple-icon.tsx
├─ components/   প্রতিটা section-এর একটা file + Bag, Cursor, Flyers, SmoothScroll, AddButton
├─ lib/          flavors.ts (data), lenis.ts (shared instance), sound.ts (Web Audio)
└─ store/        cart.ts, fly.ts (Zustand)
```

Bag-এর সব ছবি code-এ আঁকা SVG (`Bag.tsx`), রং আসে `lib/flavors.ts` থেকে। Rebrand করতে চাইলে data file বদলাও, component না।
