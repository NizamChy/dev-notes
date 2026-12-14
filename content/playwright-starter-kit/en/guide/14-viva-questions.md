---
title: "Viva questions"
summary: "16 likely questions with the key points of the answer. Practice them in the flashcards."
---

| Question | Key points of the answer |
| --- | --- |
| Why page objects? | Locators and actions in one place; a UI change is fixed once, specs read like user stories |
| Why fixtures instead of `new XPage(page)`? | No boilerplate, lazy creation, one instance per test bound to its `page` |
| What does `expectLoaded()` do? | The one assertion that proves the page rendered; `goto()` always calls it |
| Why a setup project instead of `beforeEach` login? | Logs in once per role per run; tests start signed in; faster and fewer flaky logins |
| What is in `storageState`? | The context's cookies and localStorage, saved as JSON, loaded into new contexts |
| Why assert cookies in setup? | A broken login would save an empty state and every test would fail confusingly |
| How does a storefront spec become signed in? | Import `customerTest`, which overrides the `storageState` fixture with the customer file |
| Why `getByRole` over CSS? | Matches what users see, survives styling changes, flags accessibility bugs |
| What is a web-first assertion? | `expect(locator)...` retries until it passes or times out; no sleeps |
| Why retries 0 locally and 1 on CI? | See flakes locally; absorb network blips against a remote demo on CI |
| Why `trace: 'on-first-retry'`? | Full trace exactly for the failing attempt, without the cost of tracing every test |
| What does sharding do? | Splits tests across machines; total time ≈ the slowest shard |
| Why blob reporter on CI? | Blob reports can be merged; HTML can't. `merge-reports` builds one HTML report |
| Why `fail-fast: false`? | Other shards keep running, so you see every failure in one run |
| How are secrets handled? | `.env` locally (git-ignored), repository secrets on CI; only `env.ts` reads `process.env` |
| How do tests avoid data collisions? | `buildShopper()` with a unique tag; one product per flow; `PLACE_ORDERS` guard |
