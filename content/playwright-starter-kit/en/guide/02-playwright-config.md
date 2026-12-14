---
title: "playwright.config.ts: projects, retries, reporters"
summary: "Every line of the config and why it is set that way: three projects, CI vs local behaviour, trace and video on failure."
---

```ts
// playwright.config.ts
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: env.isCI,
  // One retry on CI absorbs network blips against a remote demo; zero locally so flakes stay visible.
  retries: env.isCI ? 1 : 0,
  workers: env.isCI ? 2 : undefined,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: env.isCI ? [['blob'], ['github'], ['list']] : [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: env.baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    testIdAttribute: 'data-testid',
  },
  // projects: see below
});
```

## Line by line

- **`fullyParallel: true`**: tests inside one file also run in parallel, not just files. This only works because every test is independent (fresh browser context, its own data).
- **`forbidOnly: env.isCI`**: a forgotten `test.only` fails the CI run instead of silently skipping the rest of the suite.
- **`retries`**: 1 on CI, 0 locally. Locally you want to *see* a flaky test; on CI one retry absorbs a network blip against a remote demo. The README says: if a test needs more, fix the wait, not the retry count.
- **`workers`**: 2 on CI (small GitHub runners), Playwright's default (based on CPU cores) locally.
- **Timeouts** are layered: 45 s per test, 10 s per `expect`, 15 s per action (click, fill), 30 s per navigation.
- **`baseURL`**: comes from the typed `env` object, so `page.goto('/bag')` works against any environment.

## Reporters

| Where | Reporters | Why |
| --- | --- | --- |
| Local | `html` (`open: 'never'`) + `list` | Browse the report with `npm run report`; `list` prints progress in the terminal |
| CI | `blob` + `github` + `list` | `blob` is the raw format each shard writes so they can be merged later; `github` turns failures into GitHub Actions annotations |

## Evidence on failure

- `trace: 'on-first-retry'`: a trace is recorded only for the retried attempt. Tracing every test is slow and heavy; when a test fails and retries on CI, you get the full trace of the attempt that matters.
- `screenshot: 'only-on-failure'` and `video: 'retain-on-failure'`: video is recorded but deleted when the test passes.

## The three projects

```ts
// playwright.config.ts
projects: [
  { name: 'setup', testMatch: /setup\/.*\.setup\.ts/ },
  {
    name: 'storefront',
    testDir: './tests/storefront',
    dependencies: ['setup'],
    use: { ...devices['Desktop Chrome'] },
  },
  {
    name: 'admin',
    testDir: './tests/admin',
    dependencies: ['setup'],
    use: { ...devices['Desktop Chrome'], baseURL: env.adminURL, storageState: authFile.admin },
  },
],
```

- `setup` only matches `*.setup.ts` files. It logs in and saves cookies (section 6).
- `storefront` and `admin` have `dependencies: ['setup']`, so Playwright always runs setup first, even when you run just one project.
- `admin` overrides `baseURL` (the admin is a separate app) and loads the saved staff session for **every** admin test.
- Only Chromium. The FAQ says this keeps CI fast; to add browsers, copy the `storefront` project with `devices['Desktop Firefox']`, `devices['Desktop Safari']` or `devices['Pixel 7']`.
