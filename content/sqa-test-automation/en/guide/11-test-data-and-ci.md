---
title: "Test data, environments and CI"
summary: "Unique test data, .env and secrets, running against staging, and a GitHub Actions workflow that uploads the HTML report."
---

## Test data

- **Unique per run:** `Date.now()` or a random suffix in names, phones, emails, so re-runs never clash
- **Recognisable:** a prefix like "Automation Customer" makes test orders easy to find and clean up
- **Valid format:** a phone number should pass the site's validation (correct prefix and length), or you are testing the validator by accident
- **Logged:** `console.log` the generated data; it shows in the report output
- **Data-driven:** run the same test for many inputs

```js
const coupons = [
  { code: 'SAVE10', expected: '10%' },
  { code: 'EXPIRED', expected: 'Coupon expired' },
];
for (const c of coupons) {
  test(`coupon ${c.code}`, async ({ page }) => { /* ... */ });
}
```

## Environments

| Env | Used for |
| --- | --- |
| local / dev | developers |
| **staging / QA** | where automation should run; production-like, fake money |
| production | only read-only smoke checks, never creating real orders without agreement |

Switch environments with `baseURL` from an environment variable instead of hard-coding URLs in every test.

## .env and secrets

A local `.env` file holds things like `BASE_URL`, `ADMIN_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.

- Load it with `import 'dotenv/config'`
- `.env` goes in `.gitignore`. Commit a `.env.example` with **names only**
- On CI the same names come from **GitHub Secrets**
- Never `console.log` a password; log the data you generate, not the secrets you use

## GitHub Actions

```yaml
# .github/workflows/playwright.yml
name: Playwright Tests
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
jobs:
  test:
    timeout-minutes: 60
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: lts/*
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npx playwright test
        env:
          BASE_URL: ${{ secrets.BASE_URL }}
          ADMIN_EMAIL: ${{ secrets.ADMIN_EMAIL }}
          ADMIN_PASSWORD: ${{ secrets.ADMIN_PASSWORD }}
      - uses: actions/upload-artifact@v4
        if: ${{ !cancelled() }}
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 30
```

**Why each part:**

- `npm ci` – exact versions from the lock file, reproducible
- `install --with-deps` – browsers plus the Linux libraries they need
- `if: !cancelled()` – upload the report **even when tests fail**; that is when you need it most
- On CI, headless runs by default; a `headless: false` setting in the config would fail on a server with no display, so keep headed mode in a local/demo project

Other triggers worth knowing: `schedule` (nightly regression with cron) and `workflow_dispatch` (a "Run" button).

## Reports

- **HTML report:** pass/fail per test and browser, steps, errors, screenshots, traces. Download the artifact and run `npx playwright show-report`
- **list / line / dot:** console output
- **junit:** XML for other CI dashboards
- **Allure** and others via plugins

```js
reporter: [['html', { open: 'never' }], ['list']],
```

## Sharding big suites

```bash
npx playwright test --shard=1/4    # run in 4 parallel CI jobs
```

Then merge the reports with `npx playwright merge-reports`.
