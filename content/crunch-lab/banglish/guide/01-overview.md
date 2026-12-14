---
title: "Project ta ki, ar char ta animation tool keno"
summary: "Ekta kalponik chips brand er one-page concept site. Stack, section er list, ar kon tool kon kaj kore."
---

Crunch Lab ekta **design concept**: ekta kalponik potato-chip brand er single-page website. Eta asol dokan na, kono taka kata hoy na. Uddeshyo chilo motion er skill dekhano, tai protita section er nijer ekta animation idea ache.

Stack: Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS v4, GSAP + ScrollTrigger (`@gsap/react` diye), Lenis, Motion, React Three Fiber + three.js, Zustand. Host Vercel e.

## Section gulo, upor theke niche

| # | Section | Component | Mul idea |
| --- | --- | --- | --- |
| 1 | Intro | `Intro.tsx` + `ChipField.tsx` | 3D chips pore, loader counter, gol clip-path wipe |
| 2 | Flavors | `Hero.tsx` | Bag er spring carousel, ring er rong bodlay, letter ulte jay |
| 3 | Inside | `Inside.tsx` | GSAP pinned scroll story, bag ghore, tarpor chips hoye fete jay |
| 4 | Grab a bag | `Shop.tsx` | 3D tilt card, "+" chaple bag basket e ure jay |
| 5 | 3-pack | `BuildPack.tsx` | Clip-path reveal, 3 ta bag bachai, dam live update |
| 6 | Range | `Range.tsx` | Drag kora jay emon rail, bag gula velocity onujayi dole |
| 7 | Q&A | `QA.tsx` | Letter reveal + accordion |
| 8 | Footer | `Footer.tsx` | Scroll er sathe "STAY CRUNCHY" lekha + newsletter form |

## Ekta library na, keno onekgula

Protita tool tar shobcheye shokto jaygay:

| Kaj | Tool | Keno eta |
| --- | --- | --- |
| Scroll position er sathe bandha lomba story | GSAP ScrollTrigger | Pin + scrub + ekta timeline e nikhut position |
| Smooth wheel scroll | Lenis | Halka, ar GSAP ticker diye chalano jay |
| UI state, hover, drag, enter/exit | Motion | JSX e declarative prop, spring, `AnimatePresence`, `drag` |
| Asol 3D chips | React Three Fiber | three.js ke React component hishebe, `useFrame` protita frame e |
| Share kora state (basket, sound, urte thaka bag) | Zustand | Chhoto store, provider lage na |

GSAP shudhu **ekta** component e (`Inside.tsx`). Baki shob Motion. Tai "scroll-driven" logic ekjaygay thake.

## Folder

```text
src/
├─ app/          layout (fonts), globals.css, page.tsx, icon.svg, apple-icon.tsx
├─ components/   protita section er ekta file + Bag, Cursor, Flyers, SmoothScroll, AddButton
├─ lib/          flavors.ts (data), lenis.ts (shared instance), sound.ts (Web Audio)
└─ store/        cart.ts, fly.ts (Zustand)
```

Bag er shob chobi code e aka SVG (`Bag.tsx`), rong ashe `lib/flavors.ts` theke. Rebrand korte chaile data file bodlao, component na.
