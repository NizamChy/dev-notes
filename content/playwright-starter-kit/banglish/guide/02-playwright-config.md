---
title: "playwright.config.ts: project, retry, reporter"
summary: "Config er protiti line ar keno oivabe set kora: tin ta project, CI bonam local, fail hole trace ar video."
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

## Line dhore

- **`fullyParallel: true`**: shudhu file na, ek file er bhitorer test o parallel e chole. Eta kaj kore karon protiti test independent (notun browser context, nijer data).
- **`forbidOnly: env.isCI`**: bhule thaka `test.only` CI run ke fail korabe, chupchap baki suite skip korbe na.
- **`retries`**: CI te 1, local e 0. Local e flaky test ta *dekhte* chao; CI te remote demo er network blip ekta retry te shamlano jay. README bole: beshi retry lagle wait thik koro, retry barano na.
- **`workers`**: CI te 2 (GitHub er chhoto runner), local e Playwright er default (CPU core onujayi).
- **Timeout** gulo stor e stor e: test proti 45 s, `expect` proti 10 s, action (click, fill) proti 15 s, navigation proti 30 s.
- **`baseURL`**: typed `env` object theke ashe, tai `page.goto('/bag')` je kono environment e chole.

## Reporter

| Kothay | Reporter | Keno |
| --- | --- | --- |
| Local | `html` (`open: 'never'`) + `list` | `npm run report` diye report dekho; `list` terminal e progress dekhay |
| CI | `blob` + `github` + `list` | `blob` holo raw format, protiti shard likhe jate pore jora jay; `github` failure gulo GitHub Actions annotation banay |

## Fail hole proman

- `trace: 'on-first-retry'`: shudhu retry kora attempt er trace record hoy. Shob test e trace slow ar bhari; CI te test fail kore retry hole, dorkari attempt tar puro trace pao.
- `screenshot: 'only-on-failure'` ar `video: 'retain-on-failure'`: video record hoy, kintu test pass korle muche jay.

## Tin ta project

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

- `setup` shudhu `*.setup.ts` file dhore. Eta login kore cookie save kore (section 6).
- `storefront` ar `admin` er `dependencies: ['setup']`, tai ekta project chalaleo Playwright age setup chalay.
- `admin` `baseURL` bodlay (admin alada app) ar **protiti** admin test er jonno save kora staff session load kore.
- Shudhu Chromium. FAQ bole eta CI fast rakhe; onno browser lagle `storefront` project ta copy kore `devices['Desktop Firefox']`, `devices['Desktop Safari']` ba `devices['Pixel 7']` dao.
