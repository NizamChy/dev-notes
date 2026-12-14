---
title: "Code quality: ESLint rule যা flaky test থামায়"
summary: "Type-aware ESLint, eslint-plugin-playwright এর rule (sleep না, force না, প্রতিটা test এ assertion), strict TypeScript, Prettier।"
---

Test suite ও code, আর খারাপ test code flaky test এ পরিণত হয়। Kit প্রতিটা CI run এ এটা check করে (`lint` job)।

```js
// eslint.config.mjs
rules: {
  '@typescript-eslint/no-floating-promises': 'error',
  '@typescript-eslint/await-thenable': 'error',
},
// ...for tests/**/*.ts:
rules: {
  ...playwright.configs['flat/recommended'].rules,
  'playwright/no-wait-for-timeout': 'error',
  'playwright/no-force-option': 'error',
  'playwright/no-skipped-test': ['warn', { allowConditional: true }],
  'playwright/expect-expect': ['error', { assertFunctionNames: ['expect*', '**.expect*'] }],
},
```

| Rule | কী ধরে | কেন দরকার |
| --- | --- | --- |
| `no-floating-promises` | `click()` বা `expect()` এর আগে `await` ভুলে যাওয়া | Action শেষ হওয়ার আগে test এগিয়ে যায়: random failure এর #1 কারণ |
| `no-wait-for-timeout` | `page.waitForTimeout(2000)` | Fixed sleep slow CI তে কম, fast machine এ সময় নষ্ট। তার বদলে state এর জন্য wait করো |
| `no-force-option` | `click({ force: true })` | Force actionability check (visible, enabled, ঢাকা পড়েনি) বাদ দেয়, আসল bug লুকায় |
| `no-skipped-test` (warn, condition থাকলে allowed) | ভুলে থাকা `test.skip()` | `test.skip(!env.placeOrders, ...)` allowed কারণ এর condition আছে |
| `expect-expect` | Assertion ছাড়া test | এমনভাবে set যে `expect*` নামের helper (যেমন `header.expectBagCount`) assertion হিসেবে গোনা হয় |

```js
// eslint.config.mjs
settings: {
  // Custom test objects from src/fixtures and the setup project.
  playwright: { globalAliases: { test: ['setup', 'customerTest'] } },
},
```

Plugin default এ শুধু `test` চেনে। এই setting বলে `setup(...)` আর `customerTest(...)` ও test, তাই rule গুলো ওদেরকেও ধরে।

## TypeScript

- `strict: true` আর `noUncheckedIndexedAccess: true`: `colours[colours.length - 1]` এর type হয় `undefined` হতে পারে, তাই spec কে `!` লিখে ভাবতে হয়।
- `npm run typecheck` চালায় `tsc --noEmit` (Playwright নিজে type check না করে শুধু type মুছে ফেলে, তাই না হলে type error pass হয়ে যেত)।

## Prettier

CI তে `npm run format:check` formatting কে code review থেকে দূরে রাখে। `eslint-config-prettier` Prettier এর সাথে ঝগড়া করা ESLint rule off করে।
