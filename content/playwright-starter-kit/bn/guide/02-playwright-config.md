---
title: "playwright.config.ts: project, retry, reporter"
summary: "Config এর প্রতিটা line আর কেন ওভাবে set করা: তিনটা project, CI বনাম local, fail হলে trace আর video।"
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

## Line ধরে

- **`fullyParallel: true`**: শুধু file না, এক file এর ভিতরের test ও parallel এ চলে। এটা কাজ করে কারণ প্রতিটা test independent (নতুন browser context, নিজের data)।
- **`forbidOnly: env.isCI`**: ভুলে থাকা `test.only` CI run কে fail করাবে, চুপচাপ বাকি suite skip করবে না।
- **`retries`**: CI তে 1, local এ 0। Local এ flaky test টা *দেখতে* চাও; CI তে remote demo এর network blip একটা retry তে সামলানো যায়। README বলে: বেশি retry লাগলে wait ঠিক করো, retry বাড়িও না।
- **`workers`**: CI তে 2 (GitHub এর ছোট runner), local এ Playwright এর default (CPU core অনুযায়ী)।
- **Timeout** গুলো স্তরে স্তরে: test প্রতি 45 s, `expect` প্রতি 10 s, action (click, fill) প্রতি 15 s, navigation প্রতি 30 s।
- **`baseURL`**: typed `env` object থেকে আসে, তাই `page.goto('/bag')` যেকোনো environment এ চলে।

## Reporter

| কোথায় | Reporter | কেন |
| --- | --- | --- |
| Local | `html` (`open: 'never'`) + `list` | `npm run report` দিয়ে report দেখো; `list` terminal এ progress দেখায় |
| CI | `blob` + `github` + `list` | `blob` হলো raw format, প্রতিটা shard লেখে যাতে পরে জোড়া যায়; `github` failure গুলোকে GitHub Actions annotation বানায় |

## Fail হলে প্রমাণ

- `trace: 'on-first-retry'`: শুধু retry করা attempt এর trace record হয়। সব test এ trace slow আর ভারী; CI তে test fail করে retry হলে, দরকারি attempt টার পুরো trace পাও।
- `screenshot: 'only-on-failure'` আর `video: 'retain-on-failure'`: video record হয়, কিন্তু test pass করলে মুছে যায়।

## তিনটা project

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

- `setup` শুধু `*.setup.ts` file ধরে। এটা login করে cookie save করে (section 6)।
- `storefront` আর `admin` এর `dependencies: ['setup']`, তাই একটা project চালালেও Playwright আগে setup চালায়।
- `admin` `baseURL` বদলায় (admin আলাদা app) আর **প্রতিটা** admin test এর জন্য save করা staff session load করে।
- শুধু Chromium। FAQ বলে এটা CI fast রাখে; অন্য browser লাগলে `storefront` project টা copy করে `devices['Desktop Firefox']`, `devices['Desktop Safari']` বা `devices['Pixel 7']` দাও।
