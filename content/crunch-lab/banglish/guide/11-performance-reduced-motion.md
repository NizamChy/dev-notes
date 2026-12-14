---
title: "Phone e performance, ar reduced motion"
summary: "Chhoto screen e ki kata hoyeche ar keno, filter er bodle shosta shadow, ar prefers-reduced-motion ki dhore (ar ki dhore na)."
---

Eto animation wala page phone e shohojei atke jay. Duita commit ("Quality pass" ar "Smoother mobile performance") mul-e eta niyei. Niyom: **transform ar opacity shosta; filter, blend mode ar boro layer na.**

## Ki bodlalo ar keno

| Bodol | Kothay | Keno kaje lage |
| --- | --- | --- |
| Shudhu ring 3-6 render (bairer 3 ta bad) | `Hero.tsx` | Ring 3 emnitei viewport dheke rakhe, boro gulo odrishyo GPU layer chilo |
| Phone e ring er idle pulse nai | `Hero.tsx` | 100+ vmax er scale hoya layer protita frame e re-composite hoy |
| Phone e pasher bag e animated blur nai | `Hero.tsx` | `filter: blur` protita frame e re-rasterize hoy |
| Phone e 2 step er beshi dure bag lukano | `Hero.tsx` | Era emnitei screen er baire |
| Phone e 28 ta burst chip, blur nai (desktop e 70) | `Inside.tsx` | 70 ta blur layer scrubbed burst e atke jeto |
| 3D bag e `drop-shadow` er bodle floor shadow div | `Inside.tsx` | Bag ghorar protita frame e `drop-shadow` abar aka hoy |
| Bag ar chip e `will-change: transform` | `Inside.tsx` | Animation shuru howar age nijer layer e tule ney |
| Grain overlay off, ekta halka bag shadow | `globals.css` | Animated section er upor `mix-blend-mode: overlay` dami |
| Kom, kom-poly 3D chip, DPR cap, AA nai | `ChipField.tsx` | GPU er jonno kom pixel ar vertex |
| `ScrollTrigger.config({ ignoreMobileResize: true })`, `anticipatePin` | `SmoothScroll.tsx`, `Inside.tsx` | Address bar ashle-gele pin laph dey na |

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

Media query ta dekho: `(max-width: 767px), (pointer: coarse)`. Shudhu width dile tablet ar landscape e boro phone bad pore; `pointer: coarse` touch device dhore. `ChipField` JS e ek-i query use kore.

## Ar kichu shosta shiddhanto

- 3D chip `useFrame` e nore, React render chara (section 5 dekho).
- Per-frame value (parallax, counter) motion value ba ref diye, kokhono `useState` na.
- Marquee shudhu CSS keyframe (duibar kora list e `translateX(-50%)`), JS na.
- Intro scene `next/dynamic` + `ssr: false` diye code-split.
- Helano marquee er karone mobile e pashe scroll hoto, `overflow-x-clip` diye fix (hidden na, clip, tai upor-nicher tilt kate na).

## Reduced motion: asole ki ache

```css
/* src/app/globals.css */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
}
```

Interview e porishor niye shot thako. Ei rule **CSS** animation ar transition thamay: bhashte thaka bag, marquee, Tailwind hover transition. Eta **dhore na**:

- Motion er JS animation (spring, carousel, urte thaka bag),
- GSAP scrubbed timeline (scroll follow kore, tai user-chalito, kintu burst tobuo tibro),
- React Three Fiber intro.

README roadmap e "`prefers-reduced-motion` e R3F intro skip" ekhono baki hishebe ache. Shesh korar upay:

- App ke `<MotionConfig reducedMotion="user">` e mure dao, tahole oi user der jonno Motion transform animation bad dey.
- `gsap.matchMedia()` diye Inside timeline shudhu `(prefers-reduced-motion: no-preference)` e banao, naile static version dekhao.
- Query mile gele `ChipField` skip koro (ba intro shathe shathe bondho koro).
