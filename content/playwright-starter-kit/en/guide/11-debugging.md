---
title: "Debugging: UI mode, inspector, trace viewer, codegen"
summary: "Which tool to reach for when a test fails locally, and how to read a CI failure from the merged report."
---

| Tool | Command | Use it when |
| --- | --- | --- |
| UI mode | `npm run test:ui` | Writing or fixing tests: watch mode, time-travel through each step, pick locators |
| Headed | `npm run test:headed` | You just want to watch the browser |
| Inspector | `npm run test:debug` | Step through one action at a time, try locators live |
| HTML report | `npm run report` | After a run: errors, screenshots, video, trace per test |
| Codegen | `npm run codegen` | Record clicks to discover a good locator |

## Narrowing the run

```bash
npx playwright test tests/storefront/bag.spec.ts     # one file
npx playwright test -g "places a COD order"          # by title
npm run test:storefront                              # one project (setup still runs first)
```

## Trace viewer

The config records a trace with `trace: 'on-first-retry'`. A trace has every action, a DOM snapshot before and after it, console logs and network calls. You can open it from the HTML report and scroll through the test like a video, but with the real DOM.

Locally retries are 0, so no trace is recorded by default. To get one, run with `--trace on` (a standard Playwright CLI flag).

## A test fails only on CI

1. Open the run's summary page, download the `playwright-report` artifact and open `index.html` (or `npx playwright show-report path/to/playwright-report`).
2. Open the failing test, then the trace of the retried attempt.
3. The README's usual suspects: a different `BASE_URL`, a missing secret, or data that differs between environments.

## Codegen is a starting point

Codegen records actions and suggests locators, which is great for finding the right `getByRole`. But its output is not kit-style code: move the locators into a page object, replace raw values with `src/data`, and add the real assertions in the spec.

## When a test is flaky

- Don't add a sleep (ESLint blocks it) and don't raise retries. Find the missing wait: a `toBeVisible`, a `toHaveURL`, or a `waitForResponse` set up before the click.
- Check whether the test depends on shared data (stock, other runs' orders). `addAnyInStockSize()` exists for exactly this reason.
