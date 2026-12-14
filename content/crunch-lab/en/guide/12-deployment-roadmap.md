---
title: "Build, deployment and roadmap"
summary: "Next.js 16 config, Tailwind v4 through Turbopack, generated icons, Vercel hosting with no env vars, and what's next."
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

- Tailwind v4 runs as a **Turbopack loader** (`@tailwindcss/turbopack`) on CSS files, instead of a PostCSS config. `globals.css` is just `@import "tailwindcss";` plus an `@theme` block for fonts and brand colours (`--color-hot`, `--color-lime`, `--color-ink`, `--color-paper`).
- `cacheComponents` and `partialPrefetching` are Next.js 16 flags. This site is one static page with no data fetching, so they have little effect here; they were left on.
- The repo has an `AGENTS.md` warning that this Next.js version has breaking changes compared to older docs. Check `node_modules/next/dist/docs/` before trusting memory.

## Icons from code

- `src/app/icon.svg`: the favicon, picked up by file convention.
- `src/app/apple-icon.tsx`: uses `ImageResponse` from `next/og` to draw the 180x180 Apple touch icon from JSX at build time. No PNG checked in.

## Deployment

- Hosted on **Vercel**: https://crunch-lab-peach.vercel.app
- `npm run build` → `next build`. The only route is `/`, which pre-renders to static HTML; all motion runs on the client.
- **No environment variables**. There is no backend, no API keys, no database. The basket and newsletter are client state only (the form validates the email with a regex and shows a success message; nothing is sent).
- Push to `main` → Vercel rebuilds.

## Roadmap (from the README)

Done in Phase 1: mobile responsive pass, lighter pinned Inside scene, brand favicon + Apple icon.

Still open:

- Lazy-load / skip the R3F intro on low-end devices and `prefers-reduced-motion`
- Lighthouse + Web Vitals budget (LCP < 2.5s, INP < 200ms, CLS < 0.1)
- Open Graph image (`opengraph-image.tsx`)
- Accessibility: keyboard control for carousel and rail, focus rings, `aria-live` toasts
- Phase 2: cart drawer, persisted basket (`zustand/middleware` persist), flavor pages with a shared-element bag transition, Stripe test-mode checkout, real newsletter (Server Action)
- Phase 3: headless CMS, Bangla/English i18n, Playwright e2e + visual regression, GitHub Actions CI, analytics

Knowing the gaps is useful in an interview: it shows you know the difference between a motion demo and a production store.
