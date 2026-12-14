---
title: "Intro: loader, scroll lock ar clip-path wipe"
summary: "Nokol progress counter, intro thakakalin Lenis lock, AnimatePresence exit diye gol wipe, ar ekta asol bug jeta page atke dito."
---

Intro holo puro screen er ekta layer (`fixed inset-0 z-[180]`), boro "CRUNCH" lekhar pichone 3D chips. Counter 100% porjonto chole, tarpor layer ta chhoto hote thaka gol hoye mile jay. **Skip intro** button o ache.

## Progress counter

```tsx
// src/components/Intro.tsx
let p = 0;
const timer = setInterval(() => {
  p = Math.min(100, p + Math.random() * 2.2 + 0.5);
  setProgress(Math.floor(p));
  if (p >= 100) clearInterval(timer);
}, 45);
```

Eta **nokol** loader. Kichui download hocche na; shudhu shomoy deya jate 3D scene ta dekhano jay. Random step e eta jibonto lage. Protita 20% e lekha bodlay (`stage = Math.floor(progress / 20)`, "Slicing paper-thin", "Frying till golden"...).

## Exit wipe

```tsx
// src/components/Intro.tsx
<AnimatePresence
  onExitComplete={() => {
    getLenis()?.start();
    onDone();
  }}
>
  {open && (
    <motion.div
      key="intro"
      initial={{ clipPath: "circle(150% at 50% 50%)" }}
      exit={{ clipPath: "circle(0% at 50% 50%)", transition: { duration: 1.05, ease: [0.76, 0, 0.24, 1] } }}
    >
```

- Bondho kora mane shudhu `open = false`. `AnimatePresence` element ta `exit` chalano porjonto mount rakhe, tarpor shoray.
- `clip-path: circle()` 150% (shob dheke) theke 0% porjonto animate. Clip-path GPU er jonno shosta, layout lage na.
- `onExitComplete` wipe er **pore** chole: scroll abar chalu, ar `Site` ke janano je hero animate korte pare.

`close()` ekta ref (`closed.current`) diye pahara deya, tai Skip ar auto-close timer duijon-i eta chalate pare na.

## Scroll lock, ar bug ta

Intro thakakalin page scroll hobe na. Prothom version e chilo:

```ts
const lock = setInterval(() => getLenis()?.stop(), 50);
```

Polling lagto karon `Intro` ar `SmoothScroll` eksathe mount hoy, Lenis tokhono na-o thakte pare. Kintu `Intro` **kokhono unmount hoy na** (shudhu bhitorer `motion.div` hoy), tai interval protita 50 ms e `stop()` call korte thakto chirokal, `onExitComplete` `start()` call korar poreo. Fol: intro er pore page scroll hoto na.

Fix (commit "Fix page not scrolling after intro"):

```ts
// src/components/Intro.tsx
// Stop Lenis once it exists, then stop polling (it is restarted in onExitComplete).
const lock = setInterval(() => {
  const l = getLenis();
  if (!l) return;
  if (!closed.current) l.stop();
  clearInterval(lock);
}, 50);
```

Shikkha: `useEffect` er cleanup shudhu unmount e chole. Component jodi chirokal thake, interval ke **nijeke** clear korte hobe.

## 3D scene load kora

```tsx
// src/components/Intro.tsx
const ChipField = dynamic(() => import("./ChipField"), { ssr: false });
```

three.js er `window` ar WebGL lage, tai server e render hoy na. `next/dynamic` + `ssr: false` three.js ke alada chunk e bhag o kore, shudhu client e load hoy.
