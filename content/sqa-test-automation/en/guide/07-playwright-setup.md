---
title: "Playwright setup and config"
summary: "Install, folder layout, the config file explained line by line, and the commands you run every day."
---

## Install

```bash
mkdir shop-automation && cd shop-automation
npm init -y
npm init playwright@latest      # picks JS/TS, tests folder, GitHub Actions workflow
npm install -D dotenv           # for credentials from .env
```

Layout after setup:

```text
shop-automation/
├── tests/
│   ├── cart.spec.js
│   ├── checkout.spec.js
│   └── place-order.spec.js
├── playwright.config.js
├── .env                 # NOT committed
├── .gitignore           # node_modules, .env, playwright-report, test-results
└── .github/workflows/playwright.yml
```

## The config file

```js
// playwright.config.js
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,                 // tests in a file run in parallel too
  forbidOnly: !!process.env.CI,        // a forgotten test.only fails CI
  retries: process.env.CI ? 2 : 0,     // retry only on CI
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'https://shop.example.com',
    trace: 'on-first-retry',           // record a trace when a retry happens
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox',  use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit',   use: { ...devices['Desktop Safari'] } },
  ],
});
```

**Why each line:**

- `forbidOnly` – `test.only` is handy locally; on CI it would silently skip the rest of the suite
- `retries` on CI only – locally you want to see failures straight away
- `workers: 1` on CI – tests that create orders on a shared staging site may collide if run in parallel
- `trace: 'on-first-retry'` – the trace (DOM snapshots, network, console per step) is the best debugging tool, and recording it only on retry keeps runs fast
- `baseURL` – then tests write `page.goto('/cart')` and the same suite runs against another environment

## Watching tests run (demo mode)

When showing a flow to a team, a headed, slowed down, maximised Chromium is useful:

```js
{
  name: 'chromium-demo',
  use: {
    headless: false,
    viewport: null,                       // use the real window size
    launchOptions: { slowMo: 1000, args: ['--start-maximized'] },
  },
}
```

`slowMo` adds a delay to **every** action. Good for demos, bad for CI. Keep it in a separate project so CI stays fast.

## Everyday commands

```bash
npx playwright test                                   # everything, all browsers
npx playwright test tests/cart.spec.js --project=chromium --headed
npx playwright test -g "place order"                  # by title
npx playwright test --ui                              # UI mode: watch, pick, time-travel
npx playwright test --debug                           # step through with the inspector
npx playwright codegen https://shop.example.com       # record actions into code
npx playwright show-report                            # open the HTML report
npx playwright show-trace trace.zip
```

Keeping a small note file with the "how to run" commands for each spec, as many teams do, saves new people time.
