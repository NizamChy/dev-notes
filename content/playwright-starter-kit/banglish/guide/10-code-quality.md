---
title: "Code quality: ESLint rule ja flaky test thamay"
summary: "Type-aware ESLint, eslint-plugin-playwright er rule (sleep na, force na, protiti test e assertion), strict TypeScript, Prettier."
---

Test suite o code, ar kharap test code flaky test e porinoto hoy. Kit protiti CI run e eta check kore (`lint` job).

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

| Rule | Ki dhore | Keno dorkar |
| --- | --- | --- |
| `no-floating-promises` | `click()` ba `expect()` er age `await` bhule jawa | Action shesh howar age test egiye jay: random failure er #1 karon |
| `no-wait-for-timeout` | `page.waitForTimeout(2000)` | Fixed sleep slow CI te kom, fast machine e shomoy nosto. Tar bodole state er jonno wait koro |
| `no-force-option` | `click({ force: true })` | Force actionability check (visible, enabled, dhaka pore nei) bad dey, ashol bug lukay |
| `no-skipped-test` (warn, condition thakle allowed) | Bhule thaka `test.skip()` | `test.skip(!env.placeOrders, ...)` allowed karon er condition ache |
| `expect-expect` | Assertion chara test | Emon bhabe set je `expect*` naam er helper (jemon `header.expectBagCount`) assertion hishebe gona hoy |

```js
// eslint.config.mjs
settings: {
  // Custom test objects from src/fixtures and the setup project.
  playwright: { globalAliases: { test: ['setup', 'customerTest'] } },
},
```

Plugin default e shudhu `test` chene. Ei setting bole `setup(...)` ar `customerTest(...)` o test, tai rule gulo oderkeo dhore.

## TypeScript

- `strict: true` ar `noUncheckedIndexedAccess: true`: `colours[colours.length - 1]` er type hoy `undefined` hote pare, tai spec ke `!` likhe bhabte hoy.
- `npm run typecheck` chalay `tsc --noEmit` (Playwright nije type check na kore shudhu type muche fele, tai na hole type error pass hoye jeto).

## Prettier

CI te `npm run format:check` formatting ke code review theke dure rakhe. `eslint-config-prettier` Prettier er shathe jhogra kora ESLint rule off kore.
