---
title: "Interview talking points"
summary: "How to explain the kit in an SQA / automation interview: five topics, as points, not a script."
---

> Don't recite. Understand the points, say them in your own words, and open the code if you can share your screen.

## Q1. The kit in one minute

- Playwright + TypeScript E2E starter kit, meant to be copied into a web project
- 20 working tests against a real Next.js shop demo: storefront and a separate admin
- Page objects, custom fixtures, log-in-once setup, test data builders, typed env config
- GitHub Actions: lint job, 4 shards, merged HTML report

## Q2. How the framework is structured

- `src/` is the framework, `tests/` only the scenarios
- `BasePage` with `path`, `goto()` and `expectLoaded()`; `StorePage` adds a header component, `AdminPage` adds the sidebar
- Page objects: locators + user actions. Business assertions stay in specs
- Fixtures inject page objects (`async ({ bag, checkout, shopper }) => ...`), lazily, per test
- One file reads `process.env`; everything else uses a typed `env`

## Q3. Authentication

- A `setup` project, and the other projects depend on it
- Logs in through the real UI once per role, saves `storageState` to `.auth/*.json` (git-ignored)
- Asserts a cookie was saved, so a broken login fails loudly in setup
- Admin project loads the staff session in config; storefront is guest by default, `customerTest` opts in
- Faster runs and fewer flaky logins; login itself is still tested in `auth.spec.ts`

## Q4. Stability (how I avoid flaky tests)

- Role/label locators, no CSS classes; `filter({ visible: true })` for duplicate mobile/desktop elements
- Web-first assertions that retry; ESLint bans `waitForTimeout` and `force: true`, and catches a missing `await`
- Independent tests: fresh context, unique data from `buildShopper()`, one product per flow
- Shared demo stock: `addAnyInStockSize()` trusts the server response, not the cached page
- Retries 0 locally (see flakes), 1 on CI (network blips); trace on first retry

## Q5. CI

- `--shard=N/4` on 4 machines, `fail-fast: false`
- Each shard writes a `blob` report; a merge job runs `merge-reports` into one HTML artifact
- Upload with `if: !cancelled()` so failed runs still have reports
- URLs as variables, passwords as secrets; `PLACE_ORDERS` off on CI so runs don't create real orders
- `concurrency` cancels outdated runs on the same branch

## Honest limits (say them before they ask)

- Chromium only, to keep CI fast; other browsers are one project block away
- No API test layer yet; setup data goes through the UI
- Tests run against a shared public demo, so data can change underneath them; the kit works around it, a dedicated test environment would remove it
