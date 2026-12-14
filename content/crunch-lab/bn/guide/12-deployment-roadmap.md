---
title: "Build, deployment আর roadmap"
summary: "Next.js 16 config, Turbopack দিয়ে Tailwind v4, code থেকে বানানো icon, env var ছাড়া Vercel hosting, আর সামনে কী।"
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

- Tailwind v4 CSS file-এ **Turbopack loader** (`@tailwindcss/turbopack`) হিসেবে চলে, PostCSS config-এর বদলে। `globals.css` শুধু `@import "tailwindcss";` আর font আর brand রঙের জন্য একটা `@theme` block (`--color-hot`, `--color-lime`, `--color-ink`, `--color-paper`)।
- `cacheComponents` আর `partialPrefetching` Next.js 16-এর flag। এই site একটা static page, data fetch নেই, তাই এখানে তাদের প্রভাব কম; চালু রাখা হয়েছে।
- Repo-তে একটা `AGENTS.md` আছে, বলে এই Next.js version-এ পুরনো doc-এর তুলনায় breaking change আছে। স্মৃতিতে ভরসা না করে `node_modules/next/dist/docs/` দেখো।

## Code থেকে icon

- `src/app/icon.svg`: favicon, file convention-এ ধরা পড়ে।
- `src/app/apple-icon.tsx`: `next/og`-এর `ImageResponse` দিয়ে JSX থেকে 180x180 Apple touch icon build-এর সময় বানায়। কোনো PNG commit করা নেই।

## Deployment

- Host **Vercel**-এ: https://crunch-lab-peach.vercel.app
- `npm run build` → `next build`। Route শুধু `/`, static HTML-এ pre-render হয়; সব motion client-এ চলে।
- **কোনো environment variable নেই**। Backend নেই, API key নেই, database নেই। Basket আর newsletter শুধু client state (form regex দিয়ে email check করে success message দেখায়; কিছুই পাঠায় না)।
- `main`-এ push → Vercel আবার build করে।

## Roadmap (README থেকে)

Phase 1-এ হয়ে গেছে: mobile responsive pass, হালকা pinned Inside scene, brand favicon + Apple icon।

এখনো বাকি:

- দুর্বল device আর `prefers-reduced-motion`-এ R3F intro lazy-load / skip
- Lighthouse + Web Vitals budget (LCP < 2.5s, INP < 200ms, CLS < 0.1)
- Open Graph image (`opengraph-image.tsx`)
- Accessibility: carousel আর rail-এ keyboard, focus ring, `aria-live` toast
- Phase 2: cart drawer, basket persist (`zustand/middleware` persist), shared-element bag transition সহ flavor page, Stripe test-mode checkout, আসল newsletter (Server Action)
- Phase 3: headless CMS, Bangla/English i18n, Playwright e2e + visual regression, GitHub Actions CI, analytics

Interview-এ ফাঁকগুলো জানা কাজে লাগে: বোঝায় তুমি motion demo আর production store-এর পার্থক্য জানো।
