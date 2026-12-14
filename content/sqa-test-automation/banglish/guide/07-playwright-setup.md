---
title: "Playwright setup ar config"
summary: "Install, folder layout, config file line by line, ar protidin je command chalabe."
---

## Install

```bash
mkdir shop-automation && cd shop-automation
npm init -y
npm init playwright@latest      # picks JS/TS, tests folder, GitHub Actions workflow
npm install -D dotenv           # for credentials from .env
```

Setup er por layout:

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

## Config file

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

**Protita line keno:**

- `forbidOnly` – local e `test.only` kajer; CI te eta chupchap baki suite skip kore dito
- `retries` shudhu CI te – local e failure shathe shathe dekhte chao
- CI te `workers: 1` – shared staging site e order banano test parallel e chalale dhakka khete pare
- `trace: 'on-first-retry'` – trace (protita step er DOM snapshot, network, console) shobcheye bhalo debugging tool, ar shudhu retry te record korle run fast thake
- `baseURL` – tahole test e `page.goto('/cart')` lekha jay ar eki suite onno environment e chole

## Test cholte dekha (demo mode)

Team ke flow dekhate gele headed, slow kora, maximise kora Chromium kaje ashe:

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

`slowMo` **protita** action e delay jog kore. Demo te bhalo, CI te kharap. Alada project e rakho jate CI fast thake.

## Protidiner command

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

Protita spec er "kivabe chalabo" command niye ekta chhoto note file rakha, onek team jeta kore, notun manusher shomoy bachay.
