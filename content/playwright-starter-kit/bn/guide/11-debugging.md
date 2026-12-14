---
title: "Debugging: UI mode, inspector, trace viewer, codegen"
summary: "Local এ test fail হলে কোন tool ধরবে, আর merge করা report থেকে CI failure কীভাবে পড়বে।"
---

| Tool | Command | কখন |
| --- | --- | --- |
| UI mode | `npm run test:ui` | Test লেখা বা ঠিক করা: watch mode, প্রতিটা step এ time-travel, locator pick |
| Headed | `npm run test:headed` | শুধু browser টা দেখতে চাও |
| Inspector | `npm run test:debug` | এক এক action করে এগোনো, live locator try |
| HTML report | `npm run report` | Run এর পর: প্রতিটা test এর error, screenshot, video, trace |
| Codegen | `npm run codegen` | Click record করে ভালো locator খুঁজে বের করা |

## Run ছোট করা

```bash
npx playwright test tests/storefront/bag.spec.ts     # one file
npx playwright test -g "places a COD order"          # by title
npm run test:storefront                              # one project (setup still runs first)
```

## Trace viewer

Config `trace: 'on-first-retry'` দিয়ে trace record করে। Trace এ থাকে প্রতিটা action, তার আগে আর পরে DOM snapshot, console log আর network call। HTML report থেকে খুলে test টা video এর মতো scroll করা যায়, কিন্তু real DOM সহ।

Local এ retry 0, তাই default এ trace record হয় না। লাগলে `--trace on` দিয়ে চালাও (Playwright এর standard CLI flag)।

## Test শুধু CI তে fail করে

1. Run এর summary page থেকে `playwright-report` artifact download করে `index.html` খোলো (বা `npx playwright show-report path/to/playwright-report`)।
2. Fail করা test, তারপর retry করা attempt এর trace খোলো।
3. README এর সাধারণ কারণ: আলাদা `BASE_URL`, secret missing, বা environment ভেদে আলাদা data।

## Codegen শুধু শুরু

Codegen action record করে locator suggest করে, ঠিক `getByRole` খুঁজতে দারুণ। কিন্তু output kit-style code না: locator page object এ নেওয়া, raw value `src/data` দিয়ে বদলানো, আর spec এ আসল assertion যোগ করা লাগে।

## Test flaky হলে

- Sleep দিও না (ESLint আটকাবে), retry ও বাড়িও না। Missing wait টা খোঁজো: একটা `toBeVisible`, একটা `toHaveURL`, বা click এর আগে বানানো `waitForResponse`।
- দেখো test shared data এর উপর নির্ভর করে কিনা (stock, অন্য run এর order)। `addAnyInStockSize()` ঠিক এই কারণেই আছে।
