---
title: "Phone-এ performance, আর reduced motion"
summary: "ছোট screen-এ কী কাটা হয়েছে আর কেন, filter-এর বদলে সস্তা shadow, আর prefers-reduced-motion কী ধরে (আর কী ধরে না)।"
---

এত animation-ওয়ালা page phone-এ সহজেই আটকে যায়। দুইটা commit ("Quality pass" আর "Smoother mobile performance") মূলত এটা নিয়েই। নিয়ম: **transform আর opacity সস্তা; filter, blend mode আর বড় layer না।**

## কী বদলাল আর কেন

| বদল | কোথায় | কেন কাজে লাগে |
| --- | --- | --- |
| শুধু ring 3-6 render (বাইরের ৩টা বাদ) | `Hero.tsx` | Ring 3 এমনিতেই viewport ঢেকে রাখে, বড়গুলো অদৃশ্য GPU layer ছিল |
| Phone-এ ring-এর idle pulse নেই | `Hero.tsx` | 100+ vmax-এর scale হওয়া layer প্রতি frame-এ re-composite হয় |
| Phone-এ পাশের bag-এ animated blur নেই | `Hero.tsx` | `filter: blur` প্রতি frame-এ re-rasterize হয় |
| Phone-এ 2 step-এর বেশি দূরের bag লুকানো | `Hero.tsx` | এগুলো এমনিতেই screen-এর বাইরে |
| Phone-এ 28টা burst chip, blur নেই (desktop-এ 70) | `Inside.tsx` | 70টা blur layer scrubbed burst-এ আটকে যেত |
| 3D bag-এ `drop-shadow`-এর বদলে floor shadow div | `Inside.tsx` | Bag ঘোরার প্রতি frame-এ `drop-shadow` আবার আঁকা হয় |
| Bag আর chip-এ `will-change: transform` | `Inside.tsx` | Animation শুরুর আগে নিজের layer-এ তুলে নেয় |
| Grain overlay off, একটা হালকা bag shadow | `globals.css` | Animated section-এর উপর `mix-blend-mode: overlay` দামি |
| কম, কম-poly 3D chip, DPR cap, AA নেই | `ChipField.tsx` | GPU-র জন্য কম pixel আর vertex |
| `ScrollTrigger.config({ ignoreMobileResize: true })`, `anticipatePin` | `SmoothScroll.tsx`, `Inside.tsx` | Address bar আসা-যাওয়ায় pin লাফ দেয় না |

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

Media query টা দেখো: `(max-width: 767px), (pointer: coarse)`। শুধু width দিলে tablet আর landscape-এ বড় phone বাদ পড়ে; `pointer: coarse` touch device ধরে। `ChipField` JS-এ একই query use করে।

## আরো কিছু সস্তা সিদ্ধান্ত

- 3D chip `useFrame`-এ নড়ে, React render ছাড়া (section 5 দেখো)।
- Per-frame value (parallax, counter) motion value বা ref দিয়ে, কখনো `useState` না।
- Marquee শুধু CSS keyframe (দুইবার করা list-এ `translateX(-50%)`), JS না।
- Intro scene `next/dynamic` + `ssr: false` দিয়ে code-split।
- হেলানো marquee-র কারণে mobile-এ পাশে scroll হতো, `overflow-x-clip` দিয়ে fix (hidden না, clip, তাই উপর-নিচের tilt কাটে না)।

## Reduced motion: আসলে কী আছে

```css
/* src/app/globals.css */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
}
```

Interview-এ পরিসর নিয়ে সৎ থাকো। এই rule **CSS** animation আর transition থামায়: ভাসতে থাকা bag, marquee, Tailwind hover transition। এটা **ধরে না**:

- Motion-এর JS animation (spring, carousel, উড়ন্ত bag),
- GSAP scrubbed timeline (scroll follow করে, তাই user-চালিত, কিন্তু burst তবুও তীব্র),
- React Three Fiber intro।

README roadmap-এ "`prefers-reduced-motion`-এ R3F intro skip" এখনো বাকি হিসেবে আছে। শেষ করার উপায়:

- App কে `<MotionConfig reducedMotion="user">`-এ মুড়ে দাও, তাহলে ওই user-দের জন্য Motion transform animation বাদ দেয়।
- `gsap.matchMedia()` দিয়ে Inside timeline শুধু `(prefers-reduced-motion: no-preference)`-এ বানাও, নাহলে static version দেখাও।
- Query মিলে গেলে `ChipField` skip করো (বা intro সাথে সাথে বন্ধ করো)।
