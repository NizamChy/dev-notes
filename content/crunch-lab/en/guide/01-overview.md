---
title: "What the project is, and why four animation tools"
summary: "A one-page concept site for a fake chip brand. The stack, the section list, and which tool does which job."
---

Crunch Lab is a **design concept**: a single-page website for a fictional potato-chip brand. It is not a real store and nothing is charged. The goal was to show motion skills, so every section has its own animation idea.

Stack: Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS v4, GSAP + ScrollTrigger (via `@gsap/react`), Lenis, Motion, React Three Fiber + three.js, Zustand. Hosted on Vercel.

## Sections, top to bottom

| # | Section | Component | Main idea |
| --- | --- | --- | --- |
| 1 | Intro | `Intro.tsx` + `ChipField.tsx` | 3D falling chips, loader counter, circular clip-path wipe |
| 2 | Flavors | `Hero.tsx` | Spring carousel of bags, rings change colour, letters flip |
| 3 | Inside | `Inside.tsx` | GSAP pinned scroll story, bag rotates, then explodes into chips |
| 4 | Grab a bag | `Shop.tsx` | 3D tilt cards, "+" flies the bag into the basket |
| 5 | 3-pack | `BuildPack.tsx` | Clip-path reveal, pick 3 bags, price updates live |
| 6 | Range | `Range.tsx` | Draggable rail of hanging bags that swing with velocity |
| 7 | Q&A | `QA.tsx` | Letter reveal + accordion |
| 8 | Footer | `Footer.tsx` | Scroll-linked "STAY CRUNCHY" type + newsletter form |

## Why more than one animation library

Each tool is used where it is strongest:

| Job | Tool | Why this one |
| --- | --- | --- |
| Long scroll story tied to scroll position | GSAP ScrollTrigger | Pin + scrub + one timeline with exact positions |
| Smooth wheel scrolling | Lenis | Light, and it can be driven by the GSAP ticker |
| UI state, hover, drag, enter/exit | Motion | Declarative props in JSX, springs, `AnimatePresence`, `drag` |
| Real 3D chips | React Three Fiber | three.js as React components, `useFrame` per frame |
| Shared state (basket, sound, flying bags) | Zustand | Tiny store, no provider |

GSAP is used in **one** component (`Inside.tsx`). Everything else is Motion. That keeps the "scroll-driven" logic in one place.

## Folder

```text
src/
├─ app/          layout (fonts), globals.css, page.tsx, icon.svg, apple-icon.tsx
├─ components/   one file per section + Bag, Cursor, Flyers, SmoothScroll, AddButton
├─ lib/          flavors.ts (data), lenis.ts (shared instance), sound.ts (Web Audio)
└─ store/        cart.ts, fly.ts (Zustand)
```

All bag artwork is SVG drawn in code (`Bag.tsx`), coloured from `lib/flavors.ts`. To rebrand, you change the data file, not the components.
