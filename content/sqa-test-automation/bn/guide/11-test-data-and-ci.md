---
title: "Test data, environment আর CI"
summary: "Unique test data, .env আর secret, staging এ চালানো, আর একটা GitHub Actions workflow যা HTML report upload করে।"
---

## Test data

- **প্রতিটা run এ unique:** name, phone, email এ `Date.now()` বা random suffix, যাতে আবার চালালে ধাক্কা না লাগে
- **চেনা যায় এমন:** "Automation Customer" এর মতো prefix থাকলে test order খুঁজে পাওয়া আর পরিষ্কার করা সহজ
- **Valid format:** phone number site এর validation pass করবে (ঠিক prefix আর length), নয়তো ভুল করে validator test করছ
- **Log করা:** generate করা data `console.log` করো; report output এ দেখায়
- **Data-driven:** একই test অনেক input এর জন্য চালাও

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

| Env | কীসের জন্য |
| --- | --- |
| local / dev | developer |
| **staging / QA** | যেখানে automation চলা উচিত; production এর মতো, নকল টাকা |
| production | শুধু read-only smoke check, agreement ছাড়া কখনো আসল order না |

প্রতিটা test এ URL hard-code না করে environment variable থেকে `baseURL` দিয়ে environment বদলাও।

## .env আর secret

Local `.env` file এ থাকে `BASE_URL`, `ADMIN_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` এর মতো জিনিস।

- `import 'dotenv/config'` দিয়ে load করো
- `.env` `.gitignore` এ যায়। **শুধু নাম** সহ একটা `.env.example` commit করো
- CI তে একই নামগুলো আসে **GitHub Secrets** থেকে
- কখনো password `console.log` করবে না; generate করা data log করো, use করা secret না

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

**প্রতিটা অংশ কেন:**

- `npm ci` – lock file থেকে exact version, reproducible
- `install --with-deps` – browser আর তাদের দরকারি Linux library
- `if: !cancelled()` – **test fail করলেও** report upload; তখনই এটা সবচেয়ে দরকার
- CI তে default এ headless চলে; config এ `headless: false` থাকলে display ছাড়া server এ fail করবে, তাই headed mode local/demo project এ রাখো

আরও জানা ভালো trigger: `schedule` (cron দিয়ে nightly regression) আর `workflow_dispatch` (একটা "Run" button)।

## Report

- **HTML report:** প্রতিটা test আর browser এর pass/fail, step, error, screenshot, trace। Artifact download করে `npx playwright show-report` চালাও
- **list / line / dot:** console output
- **junit:** অন্য CI dashboard এর জন্য XML
- **Allure** আর অন্যান্য plugin দিয়ে

```js
reporter: [['html', { open: 'never' }], ['list']],
```

## বড় suite sharding

```bash
npx playwright test --shard=1/4    # run in 4 parallel CI jobs
```

তারপর `npx playwright merge-reports` দিয়ে report merge করো।
