---
title: "Test data, environment ar CI"
summary: "Unique test data, .env ar secret, staging e chalano, ar ekta GitHub Actions workflow ja HTML report upload kore."
---

## Test data

- **Protita run e unique:** name, phone, email e `Date.now()` ba random suffix, jate abar chalale dhakka na lage
- **Chena jay emon:** "Automation Customer" er moto prefix thakle test order khuje paoa ar porishkar kora shohoj
- **Valid format:** phone number site er validation pass korbe (thik prefix ar length), noyto bhul kore validator test korcho
- **Log kora:** generate kora data `console.log` koro; report output e dekhay
- **Data-driven:** eki test onek input er jonno chalao

```js
const coupons = [
  { code: 'SAVE10', expected: '10%' },
  { code: 'EXPIRED', expected: 'Coupon expired' },
];
for (const c of coupons) {
  test(`coupon ${c.code}`, async ({ page }) => { /* ... */ });
}
```

## Environment

| Env | Kiser jonno |
| --- | --- |
| local / dev | developer |
| **staging / QA** | jekhane automation chola uchit; production er moto, nokol taka |
| production | shudhu read-only smoke check, agreement chhara kokhono asol order na |

Protita test e URL hard-code na kore environment variable theke `baseURL` diye environment bodlao.

## .env ar secret

Local `.env` file e thake `BASE_URL`, `ADMIN_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` er moto jinish.

- `import 'dotenv/config'` diye load koro
- `.env` `.gitignore` e jay. **Shudhu nam** shoho ekta `.env.example` commit koro
- CI te eki nam gulo ashe **GitHub Secrets** theke
- Kokhono password `console.log` korbe na; generate kora data log koro, use kora secret na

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

**Protita ongsho keno:**

- `npm ci` – lock file theke exact version, reproducible
- `install --with-deps` – browser ar tader dorkari Linux library
- `if: !cancelled()` – **test fail korleo** report upload; tokhoni eta shobcheye dorkar
- CI te default e headless chole; config e `headless: false` thakle display chhara server e fail korbe, tai headed mode local/demo project e rakho

Ar jana bhalo trigger: `schedule` (cron diye nightly regression) ar `workflow_dispatch` (ekta "Run" button).

## Report

- **HTML report:** protita test ar browser er pass/fail, step, error, screenshot, trace. Artifact download kore `npx playwright show-report` chalao
- **list / line / dot:** console output
- **junit:** onno CI dashboard er jonno XML
- **Allure** ar onnanno plugin diye

```js
reporter: [['html', { open: 'never' }], ['list']],
```

## Boro suite sharding

```bash
npx playwright test --shard=1/4    # run in 4 parallel CI jobs
```

Tarpor `npx playwright merge-reports` diye report merge koro.
