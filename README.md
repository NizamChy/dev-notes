# dev-notes

**Live:** https://dev-notes-nizamchy.vercel.app

Web development notes built around real projects, in three languages: **বাংলা** (Bengali script, technical terms kept in English), **English** and **Banglish**. Each topic has:

- **Guide**: the project explained section by section, with highlighted code
- **Quiz**: multiple-choice questions with an explanation for every answer
- **Viva flashcards**: flip cards for interview and viva practice
- **Progress ticks**: mark a section as read and a red tick appears in the notebook margin (saved in your browser only, shared across languages)

The language switch keeps you on the same page and is remembered with a cookie. There is a dark khata and a light one on old yellowed paper; the choice is saved in your browser, and by default it follows your system setting.

The masthead carries a hand-drawn **Nizam** signature (an SVG pen stroke that writes itself once on load, `src/components/Signature.tsx`), and the favicon is a small khata page with a signature N (`src/app/icon.svg`, plus `favicon.ico` and `apple-icon.png`). The layout is checked at phone, tablet and desktop widths in both themes.

Built with Next.js (App Router, fully static), TypeScript and Shiki.

## Topics

| Topic | Project |
| --- | --- |
| EventHive API | [NizamChy/eventhive-api](https://github.com/NizamChy/eventhive-api): Express 5, TypeScript, PostgreSQL, JWT |
| Dream Craft Events | [NizamChy/dream-craft-events-v2](https://github.com/NizamChy/dream-craft-events-v2): Next.js 16, Express 5, Prisma 7, PostgreSQL, TanStack Query, Zustand |
| Nexa Chat | [NizamChy/nexa-chat](https://github.com/NizamChy/nexa-chat): Next.js 16, Socket.IO client, TanStack Query, Axios |
| CP · DSA · Interview Prep | [NizamChy/cp-dsa-interview-prep](https://github.com/NizamChy/cp-dsa-interview-prep): C++17, 22 DSA patterns, contest library, Google interview guides, GitHub Actions CI |
| Feeror | [NizamChy/feeror](https://github.com/NizamChy/feeror): clothing e-commerce, Next.js storefront + admin, Neon Postgres, Better Auth, COD checkout |
| Prokriti Zone | [NizamChy/prokriti-zone](https://github.com/NizamChy/prokriti-zone): Bangla-first organic shop, Next.js 16, Supabase, a Postgres function for orders |
| Torongo | [NizamChy/torongo](https://github.com/NizamChy/torongo): live TV in the browser, Astro, Preact, hls.js, daily stream checks in GitHub Actions |
| NoTension Web | [NizamChy/notension-web](https://github.com/NizamChy/notension-web): multi-service marketplace, Next.js 16, Hono, Drizzle, PostGIS |
| Crunch Lab | [NizamChy/crunch-lab](https://github.com/NizamChy/crunch-lab): animated concept site, GSAP ScrollTrigger, Lenis, Motion, React Three Fiber |
| Buddy Script | [NizamChy/buddy-script](https://github.com/NizamChy/buddy-script): social feed, Next.js, Express, Prisma, PostgreSQL, keyset pagination |
| Playwright Starter Kit | Private repo: Playwright + TypeScript E2E kit with page objects, fixtures, auth setup and sharded CI |
| SQA & Test Automation | No repo: SQA basics, test design, bug reports and Playwright flows for a storefront and an admin panel, written from real work in a generic form |

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static build of every page
```

## Add a new topic

Create a folder under `content/`. The folder name becomes the URL (`/<lang>/my-topic`). Each language gets its own subfolder: `bn`, `en` or `banglish`.

```text
content/my-topic/
├── topic.json             # required, shared by all languages
├── banglish/
│   ├── guide/
│   │   ├── 01-intro.md    # NN-slug.md, sorted by the number
│   │   └── 02-setup.md
│   ├── quiz.json          # optional
│   └── flashcards.json    # optional
├── en/                    # same file names as banglish/
└── bn/
```

A language folder can be left out. Readers who pick it see the Banglish version (or whichever exists) with a short note saying so. Keep the guide file names the same in every language, so the switch lands on the same section and the read ticks carry over.

**topic.json**

```json
{
  "title": "My Topic",
  "summary": { "en": "One or two sentences.", "banglish": "Ek-dui line e project ta.", "bn": "এক-দুই লাইনে project টা।" },
  "tags": ["Next.js", "Prisma"],
  "links": [{ "label": "Source code", "url": "https://github.com/..." }],
  "updated": "2026-12-01"
}
```

`title` and `summary` can be a plain string or an object per language. Topics are listed newest `updated` first.

**<lang>/guide/NN-slug.md**: GitHub-flavoured markdown with frontmatter. Fenced code blocks with a language (`ts`, `sql`, `bash`, `text`) get syntax highlighting.

```markdown
---
title: "Section title"
summary: "One line shown in the section list."
---

Body text...
```

**<lang>/quiz.json**: `answer` is the zero-based index of the correct option.

```json
[{ "q": "Question?", "options": ["A", "B", "C"], "answer": 1, "explain": "Why B is right." }]
```

**<lang>/flashcards.json**

```json
[{ "q": "Question?", "a": "Short answer." }]
```

Push to `main` and Vercel rebuilds the site.

## License

MIT
