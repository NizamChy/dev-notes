---
title: "Fly-to-basket, nav, cursor আর sound"
summary: "উড়ন্ত bag আর basket-এর জন্য Zustand store, bezier পথে ওড়া, layoutId nav pill, page দেখে রং বদলানো nav, আর বানানো crunch শব্দ।"
---

## দুইটা ছোট Zustand store

```ts
// src/store/fly.ts
launch: (flavorId, el, opts) => {
  const r = el.getBoundingClientRect();
  const flyer: Flyer = {
    key: ++k,
    flavorId,
    from: { x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.min(r.width, 130) },
    to: basketPoint(),
    label: opts?.label === undefined ? null : opts.label,
    delay: opts?.delay ?? 0,
  };
  set((s) => ({ flyers: [...s.flyers, flyer] }));
},
```

- Card-এর "+" button `launch(flavor.id, bagRef.current, ...)` call করে। Store মাপে **bag টা screen-এ কোথায়** আর basket icon কোথায় (`#basket-icon`)।
- `Flyers` (একটা fixed overlay) প্রতিটা flyer-এর জন্য একটা `FlyingBag` render করে। নামলে `land(key)` এটা সরায় আর `landed` বাড়ায়, আর `useCart().add()` item basket-এ দেয়, toast দেখায়।
- Zustand কেন: Shop card, BuildPack, overlay আর Nav tree-তে অনেক দূরে। Selector সহ store (`useFly((s) => s.launch)`) মানে প্রতিটা component শুধু তার পড়া অংশ বদলালেই re-render হয়। Provider লাগে না।

## ওড়ার পথ

```tsx
// src/components/Flyers.tsx
const cx = (f.from.x + f.to.x) / 2;
const cy = Math.min(f.from.y, f.to.y) - 220;
const bez = (a: number, c: number, b: number, t: number) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;
const x = useTransform(p, (t) => bez(f.from.x, cx, f.to.x, t) - f.from.w / 2);
const y = useTransform(p, (t) => bez(f.from.y, cy, f.to.y, t) - (f.from.w * 1.425) / 2);

useEffect(() => {
  const ctl = animate(p, 1, { duration: 0.9, delay: f.delay, ease: [0.55, 0, 0.3, 1], onComplete: () => { /* add + land */ } });
  return () => ctl.stop();
}, []);
```

একটা motion value `p` 0 → 1 যায়। x আর y একটা **quadratic bezier**, control point দুই মাথা থেকে 220 px উপরে, তাই bag উপরে উঠে basket-এ পড়ে। Scale, rotate, opacity-ও `p` থেকে। একটা animation, পাঁচটা property একসাথে। 3-pack-এ `delay: i * 0.12`, তাই তিনটা bag একটার পর একটা ওড়ে, আর শুধু শেষটা toast দেখায়।

## Nav: active pill আর রং

```tsx
// src/components/Nav.tsx
{active === l.id && (
  <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full ..." transition={{ type: "spring", stiffness: 420, damping: 34 }} />
)}
```

- `layoutId`: pill একটা link-এর নিচে unmount হয়ে একই `layoutId` নিয়ে অন্য link-এর নিচে mount হলে, Motion পুরনো box থেকে নতুন box-এ animate করে। এক prop-এ shared-element transition।
- Active section আসে `IntersectionObserver` থেকে, `rootMargin: "-45% 0px -50% 0px"`, screen-এর মাঝে একটা পাতলা band।
- লেখার রং: "কোন section active" না, জিজ্ঞেস করে "bar-এর **ঠিক নিচে** আসলে কী আছে":

```ts
// src/components/Nav.tsx
const hit = document
  .elementsFromPoint(window.innerWidth / 2, 34)
  .find((el) => !el.closest("header") && el.closest("section, footer, [data-nav-dark]"));
setOnDark(!!hit?.closest(DARK_SELECTOR));
```

  Frame-এ বড়জোর একবার (scroll-এ `requestAnimationFrame` throttle)। এটা dark 3-pack box-এর উপর nav পড়া যেত না এমন bug ঠিক করেছে; box টা light section-এর ভেতরে, তাই তাতে `data-nav-dark`।

## Custom cursor

```tsx
// src/components/Cursor.tsx
const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
if (!fine) return;
document.documentElement.classList.add("cursor-none-desktop");
```

শুধু আসল mouse-ওয়ালা device-এ। `mix-blend-difference` সহ দুইটা গোল (যেকোনো রঙে দেখা যায়): একটা dot যেটা হুবহু follow করে, আর একটা ring spring-এ পেছনে থাকে, `a, button, [data-cursor]`-এর উপর বড় হয়।

## বানানো crunch শব্দ

```ts
// src/lib/sound.ts
export function crunch(intensity = 1) {
  if (typeof window === "undefined" || !useCart.getState().sound) return;
  ctx ??= new AudioContext();
  // ...fill a 90-140 ms buffer with decaying random noise...
  filter.type = "bandpass";
  filter.frequency.value = 2200 + Math.random() * 1800;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}
```

কোনো audio file নেই। দ্রুত কমে যাওয়া white noise band-pass filter দিয়ে গেলে crunch-এর মতো শোনায়; random length আর frequency প্রতিটা click কে একটু আলাদা করে। Sound **default-এ off** (`sound: false`), আর `AudioContext` lazily বানানো হয়, user click-এর পরে, browser-এর autoplay নিয়ম এটাই চায়। `useCart.getState()` React-এর বাইরে store পড়ে।
