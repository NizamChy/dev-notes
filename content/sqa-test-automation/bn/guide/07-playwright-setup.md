---
title: "Playwright setup আর config"
summary: "Install, folder layout, config file line by line, আর প্রতিদিন যে command চালাবে।"
---

## Install

```bash
mkdir shop-automation && cd shop-automation
npm init -y
npm init playwright@latest      # picks JS/TS, tests folder, GitHub Actions workflow
npm install -D dotenv           # for credentials from .env
```

Setup এর পর layout:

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

**প্রতিটা line কেন:**

- `forbidOnly` – local এ `test.only` কাজের; CI তে এটা চুপচাপ বাকি suite skip করে দিত
- `retries` শুধু CI তে – local এ failure সাথে সাথে দেখতে চাও
- CI তে `workers: 1` – shared staging site এ order বানানো test parallel এ চালালে ধাক্কা খেতে পারে
- `trace: 'on-first-retry'` – trace (প্রতিটা step এর DOM snapshot, network, console) সবচেয়ে ভালো debugging tool, আর শুধু retry তে record করলে run fast থাকে
- `baseURL` – তাহলে test এ `page.goto('/cart')` লেখা যায় আর একই suite অন্য environment এ চলে

## Test চলতে দেখা (demo mode)

Team কে flow দেখাতে গেলে headed, slow করা, maximise করা Chromium কাজে আসে:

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

`slowMo` **প্রতিটা** action এ delay যোগ করে। Demo তে ভালো, CI তে খারাপ। আলাদা project এ রাখো যাতে CI fast থাকে।

## প্রতিদিনের command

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

প্রতিটা spec এর "কীভাবে চালাবো" command নিয়ে একটা ছোট note file রাখা, অনেক team যেটা করে, নতুন মানুষের সময় বাঁচায়।
