---
title: "Fly-to-basket, nav, cursor ar sound"
summary: "Urte thaka bag ar basket er jonno Zustand store, bezier pothe ura, layoutId nav pill, page dekhe rong bodlano nav, ar banano crunch shobdo."
---

## Duita chhoto Zustand store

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

- Card er "+" button `launch(flavor.id, bagRef.current, ...)` call kore. Store mape **bag ta screen e kothay** ar basket icon kothay (`#basket-icon`).
- `Flyers` (ekta fixed overlay) protita flyer er jonno ekta `FlyingBag` render kore. Namle `land(key)` eta shoray ar `landed` baray, ar `useCart().add()` item basket e dey, toast dekhay.
- Zustand keno: Shop card, BuildPack, overlay ar Nav tree te onek dure. Selector shoho store (`useFly((s) => s.launch)`) mane protita component shudhu tar pora angsho bodlalei re-render hoy. Provider lage na.

## Urar poth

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

Ekta motion value `p` 0 → 1 jay. x ar y ekta **quadratic bezier**, control point dui matha theke 220 px upore, tai bag upore uthe basket e pore. Scale, rotate, opacity o `p` theke. Ekta animation, panch ta property eksathe. 3-pack e `delay: i * 0.12`, tai tin ta bag ekta-r por ekta ure, ar shudhu shesh ta toast dekhay.

## Nav: active pill ar rong

```tsx
// src/components/Nav.tsx
{active === l.id && (
  <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full ..." transition={{ type: "spring", stiffness: 420, damping: 34 }} />
)}
```

- `layoutId`: pill ekta link er niche unmount hoye ek-i `layoutId` niye onno link er niche mount hole, Motion purono box theke notun box e animate kore. Ek prop e shared-element transition.
- Active section ashe `IntersectionObserver` theke, `rootMargin: "-45% 0px -50% 0px"`, screen er majhe ekta patla band.
- Lekhar rong: "kon section active" na, jiggesh kore "bar er **thik niche** asole ki ache":

```ts
// src/components/Nav.tsx
const hit = document
  .elementsFromPoint(window.innerWidth / 2, 34)
  .find((el) => !el.closest("header") && el.closest("section, footer, [data-nav-dark]"));
setOnDark(!!hit?.closest(DARK_SELECTOR));
```

  Frame e boro jor ekbar (scroll e `requestAnimationFrame` throttle). Eta dark 3-pack box er upor nav pora jeto na emon bug thik koreche; box ta light section er bhitore, tai tate `data-nav-dark`.

## Custom cursor

```tsx
// src/components/Cursor.tsx
const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
if (!fine) return;
document.documentElement.classList.add("cursor-none-desktop");
```

Shudhu asol mouse wala device e. `mix-blend-difference` shoho duita gol (je kono rong e dekha jay): ekta dot jeta hubohu follow kore, ar ekta ring spring e pichone thake, `a, button, [data-cursor]` er upor boro hoy.

## Banano crunch shobdo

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

Kono audio file nai. Druto kome jaoya white noise band-pass filter diye gele crunch er moto shona jay; random length ar frequency protita click ke ektu alada kore. Sound **default e off** (`sound: false`), ar `AudioContext` lazily bane, user click er pore, browser er autoplay niyom eta-i chay. `useCart.getState()` React er baire store pore.
