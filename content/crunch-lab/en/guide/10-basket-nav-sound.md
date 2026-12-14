---
title: "Fly-to-basket, nav, cursor and sound"
summary: "Zustand stores for flying bags and the basket, a bezier flight path, the layoutId nav pill, a nav colour that samples the page, and a synthesized crunch."
---

## Two small Zustand stores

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

- A card's "+" button calls `launch(flavor.id, bagRef.current, ...)`. The store measures **where the bag is on screen** and where the basket icon is (`#basket-icon`).
- `Flyers` (a fixed overlay) renders one `FlyingBag` per flyer. When it lands, `land(key)` removes it and bumps `landed`, and `useCart().add()` puts the item in the basket and shows a toast.
- Why Zustand: the Shop card, the BuildPack, the overlay and the Nav are far apart in the tree. A store with selectors (`useFly((s) => s.launch)`) means each component re-renders only for the slice it reads. No provider needed.

## The flight path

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

One motion value `p` goes 0 → 1. x and y are a **quadratic bezier** with the control point 220 px above both ends, so the bag arcs up and drops into the basket. Scale, rotate and opacity are also derived from `p`. One animation, five properties in sync. The 3-pack uses `delay: i * 0.12` so three bags fly one after another, and only the last one shows a toast.

## Nav: active pill and colour

```tsx
// src/components/Nav.tsx
{active === l.id && (
  <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full ..." transition={{ type: "spring", stiffness: 420, damping: 34 }} />
)}
```

- `layoutId`: when the pill unmounts under one link and mounts under another with the same `layoutId`, Motion animates it from the old box to the new one. A shared-element transition in one prop.
- The active section comes from an `IntersectionObserver` with `rootMargin: "-45% 0px -50% 0px"`, a thin band in the middle of the screen.
- Text colour: instead of "which section is active", it asks "what is actually **under the bar**":

```ts
// src/components/Nav.tsx
const hit = document
  .elementsFromPoint(window.innerWidth / 2, 34)
  .find((el) => !el.closest("header") && el.closest("section, footer, [data-nav-dark]"));
setOnDark(!!hit?.closest(DARK_SELECTOR));
```

  Run at most once per frame (`requestAnimationFrame` throttle on scroll). This fixed an unreadable nav over the dark 3-pack box, which sits inside a light section; the box carries `data-nav-dark`.

## Custom cursor

```tsx
// src/components/Cursor.tsx
const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
if (!fine) return;
document.documentElement.classList.add("cursor-none-desktop");
```

Only on real mouse devices. Two circles with `mix-blend-difference` (always visible on any colour): a dot that follows exactly, and a ring on a spring that lags behind and grows over `a, button, [data-cursor]`.

## Synthesized crunch sound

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

No audio files. White noise with a fast decay through a band-pass filter sounds like a crunch; random length and frequency make every click slightly different. Sound is **off by default** (`sound: false`) and the `AudioContext` is created lazily, after a user click, which is what browser autoplay rules want. `useCart.getState()` reads the store outside React.
