# dev-notes

**Live:** https://dev-notes-nizamchy.vercel.app

Web development notes in Banglish, built around real projects. Each topic has:

- **Guide**: the project explained section by section, with highlighted code
- **Quiz**: multiple-choice questions with an explanation for every answer
- **Viva flashcards**: flip cards for interview and viva practice
- **Progress ticks**: mark a section as read and a red tick appears in the notebook margin (saved in your browser only)

Built with Next.js (App Router, fully static), TypeScript and Shiki.

## Topics

| Topic | Project |
| --- | --- |
| EventHive API | [NizamChy/eventhive-api](https://github.com/NizamChy/eventhive-api): Express 5, TypeScript, PostgreSQL, JWT |

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static build of every page
```

## Add a new topic

Create a folder under `content/`. The folder name becomes the URL (`/my-topic`).

```text
content/my-topic/
├── topic.json         # required
├── guide/
│   ├── 01-intro.md    # NN-slug.md, sorted by the number
│   └── 02-setup.md
├── quiz.json          # optional
└── flashcards.json    # optional
```

**topic.json**

```json
{
  "title": "My Topic",
  "summary": "One or two sentences about the project.",
  "tags": ["Next.js", "Prisma"],
  "links": [{ "label": "Source code", "url": "https://github.com/..." }],
  "updated": "2026-12-01"
}
```

Topics are listed newest `updated` first.

**guide/NN-slug.md**: GitHub-flavoured markdown with frontmatter. Fenced code blocks with a language (`ts`, `sql`, `bash`, `text`) get syntax highlighting.

```markdown
---
title: "Section title"
summary: "One line shown in the section list."
---

Body text...
```

**quiz.json**: `answer` is the zero-based index of the correct option.

```json
[{ "q": "Question?", "options": ["A", "B", "C"], "answer": 1, "explain": "Why B is right." }]
```

**flashcards.json**

```json
[{ "q": "Question?", "a": "Short answer." }]
```

Push to `main` and Vercel rebuilds the site.

## License

MIT
