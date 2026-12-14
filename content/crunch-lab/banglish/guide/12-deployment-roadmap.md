---
title: "Build, deployment ar roadmap"
summary: "Next.js 16 config, Turbopack diye Tailwind v4, code theke banano icon, env var chara Vercel hosting, ar shamne ki."
---

## Config

```ts
// next.config.ts
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};
```

- Tailwind v4 CSS file e **Turbopack loader** (`@tailwindcss/turbopack`) hishebe chole, PostCSS config er bodle. `globals.css` shudhu `@import "tailwindcss";` ar font ar brand rong er jonno ekta `@theme` block (`--color-hot`, `--color-lime`, `--color-ink`, `--color-paper`).
- `cacheComponents` ar `partialPrefetching` Next.js 16 er flag. Ei site ekta static page, data fetch nai, tai ekhane tader probhab kom; chalu rakha hoyeche.
- Repo te ekta `AGENTS.md` ache, bole ei Next.js version e purono doc er tulonay breaking change ache. Smriti te bhorsa na kore `node_modules/next/dist/docs/` dekho.

## Code theke icon

- `src/app/icon.svg`: favicon, file convention e dhora pore.
- `src/app/apple-icon.tsx`: `next/og` er `ImageResponse` diye JSX theke 180x180 Apple touch icon build er shomoy banay. Kono PNG commit kora nai.

## Deployment

- Host **Vercel** e: https://crunch-lab-peach.vercel.app
- `npm run build` → `next build`. Route shudhu `/`, static HTML e pre-render hoy; shob motion client e chole.
- **Kono environment variable nai**. Backend nai, API key nai, database nai. Basket ar newsletter shudhu client state (form regex diye email check kore success message dekhay; kichui pathay na).
- `main` e push → Vercel abar build kore.

## Roadmap (README theke)

Phase 1 e hoye geche: mobile responsive pass, halka pinned Inside scene, brand favicon + Apple icon.

Ekhono baki:

- Durbol device ar `prefers-reduced-motion` e R3F intro lazy-load / skip
- Lighthouse + Web Vitals budget (LCP < 2.5s, INP < 200ms, CLS < 0.1)
- Open Graph image (`opengraph-image.tsx`)
- Accessibility: carousel ar rail e keyboard, focus ring, `aria-live` toast
- Phase 2: cart drawer, basket persist (`zustand/middleware` persist), shared-element bag transition shoho flavor page, Stripe test-mode checkout, asol newsletter (Server Action)
- Phase 3: headless CMS, Bangla/English i18n, Playwright e2e + visual regression, GitHub Actions CI, analytics

Interview e fak gulo jana kaje lage: bojhay tumi motion demo ar production store er parthokko jano.
