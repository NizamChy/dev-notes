---
title: "Motion: hero carousel"
summary: "Mouse parallax-এর জন্য motion value আর spring, একটা index-এ চলা arc carousel, AnimatePresence দিয়ে letter flip, আর library ছাড়া swipe।"
---

Hero-তে 9টা bag একটা arc-এ। Active টা মাঝখানে বড়; background আর ring ওই flavor-এর রঙে বদলায়। প্রতি 3.2 s-এ autoplay।

## একটা number পুরো layout চালায়

```tsx
// src/components/Hero.tsx
function offset(i: number, active: number) {
  let d = i - active;
  if (d > N / 2) d -= N;
  if (d < -N / 2) d += N;
  return d;
}
```

`d` মানে bag `i` active bag থেকে কত step দূরে, ঘুরে আসে (তাই carousel গোল)। প্রতিটা visual value `d`-এর একটা formula:

```tsx
// src/components/Hero.tsx
animate={ready ? {
  x: d * spacing,
  y: ad * ad * 9 + (d === 0 ? -20 : 0),   // ad = |d|, squared → an arc
  scale: d === 0 ? 1.55 : 1 - ad * 0.06,
  rotateZ: d * 7,
  rotateY: d * -14,
  opacity: visible ? 1 : 0,
  filter: mobile || d === 0 ? "blur(0px)" : `blur(${Math.max(0, ad - 2) * 1.5}px)`,
} : { opacity: 0, y: 300 }}
transition={{ type: "spring", stiffness: 120, damping: 18, mass: 0.9 }}
```

`active` বদলানোই একমাত্র state update। Motion প্রতিটা bag কে যেখানে আছে সেখান থেকে নতুন target-এ spring দিয়ে নেয়, তাই মাঝপথে থামালে (দ্রুত দুইবার click) কখনো লাফ দেয় না। UI-তে fixed-duration tween-এর বদলে spring use করার মূল কারণ এটা।

## Re-render ছাড়া mouse parallax

```tsx
// src/components/Hero.tsx
const mx = useMotionValue(0);
const sx = useSpring(mx, { stiffness: 60, damping: 18 });
const ringX = useTransform(sx, (v) => v * 30);
const tiltY = useTransform(sx, (v) => v * 10);
// on the section:
onPointerMove={(e) => { mx.set(e.clientX / window.innerWidth - 0.5); /* my likewise */ }}
```

- `useMotionValue` value রাখে **React state-এর বাইরে**। `.set()` component re-render করে না।
- `useSpring` এটাকে দেরি করে follow করে, `useTransform` map করে (ring 30 px নড়ে, bag group 10° হেলে)।
- `style={{ x: ringX }}`-এ দিলে Motion প্রতি frame-এ transform সরাসরি DOM-এ লেখে।

Pointer move অনেক ঘন ঘন আসে; `useState` হলে প্রতিটায় পুরো carousel re-render হতো।

## Flavor বদলালে letter flip

```tsx
// src/components/Hero.tsx
<AnimatePresence mode="wait">
  <motion.h2 key={flavor.id}>
    {/* each letter: */}
    <motion.span
      initial={{ y: "105%", rotateX: -80 }}
      animate={{ y: "0%", rotateX: 0 }}
      exit={{ y: "-105%", rotateX: 80 }}
      transition={{ duration: 0.45, delay: (wi * 4 + ci) * 0.018, ease: [0.22, 1, 0.36, 1] }}
    />
```

- `key={flavor.id}`: নতুন key মানে "অন্য element", তাই পুরনো title বের হয়, নতুনটা ঢোকে।
- `mode="wait"`: পুরনো title পুরো বের হওয়ার পর নতুনটা আসে। Overlap নেই।
- শব্দগুলো `overflow-hidden` span-এ, তাই letter গুলো নিচ থেকে একটা "mask"-এর ভেতর দিয়ে উঠে আসে।

Progress bar-ও একই key trick use করে: `<motion.span key={active} animate={{ width: "100%" }} transition={{ duration: 3.2 }}/>` প্রতিবার `active` বদলালে 0 থেকে শুরু হয়, 3.2 s autoplay-এর সাথে হুবহু তাল মেলে।

## সাধারণ pointer event দিয়ে swipe

```tsx
// src/components/Hero.tsx
onPointerDown={(e) => (dragStart.current = e.clientX)}
onPointerUp={(e) => {
  if (dragStart.current === null) return;
  const dx = e.clientX - dragStart.current;
  dragStart.current = null;
  if (Math.abs(dx) > 60) { setAutoplay(false); go(dx < 0 ? 1 : -1); }
}}
```

60 px-এর সীমা swipe আর tap কে আলাদা করে। Pointer event এক handler-এ mouse আর touch দুটোই ধরে। User নিজে কিছু করলেই autoplay বন্ধ: control এখন user-এর হাতে।
