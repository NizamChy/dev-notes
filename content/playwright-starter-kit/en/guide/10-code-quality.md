---
title: "Code quality: ESLint rules that stop flaky tests"
summary: "Type-aware ESLint, eslint-plugin-playwright rules (no sleeps, no force, every test asserts), strict TypeScript, Prettier."
---

A test suite is code, and bad test code turns into flaky tests. The kit checks it on every CI run (the `lint` job).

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

| Rule | What it catches | Why it matters |
| --- | --- | --- |
| `no-floating-promises` | A missing `await` before `click()` or `expect()` | The test moves on before the action finishes: the #1 cause of random failures |
| `no-wait-for-timeout` | `page.waitForTimeout(2000)` | A fixed sleep is too short on slow CI and wasted time on fast machines. Wait for a state instead |
| `no-force-option` | `click({ force: true })` | Force skips the actionability checks (visible, enabled, not covered) and hides real bugs |
| `no-skipped-test` (warn, conditional allowed) | A forgotten `test.skip()` | `test.skip(!env.placeOrders, ...)` is still allowed because it has a condition |
| `expect-expect` | A test with no assertion | Configured so helpers named `expect*` (like `header.expectBagCount`) count as assertions |

```js
// eslint.config.mjs
settings: {
  // Custom test objects from src/fixtures and the setup project.
  playwright: { globalAliases: { test: ['setup', 'customerTest'] } },
},
```

The plugin only knows `test` by default. This setting tells it that `setup(...)` and `customerTest(...)` are tests too, so the rules apply to them.

## TypeScript

- `strict: true` and `noUncheckedIndexedAccess: true`: `colours[colours.length - 1]` is typed as possibly `undefined`, so the spec has to write `!` and think about it.
- `npm run typecheck` runs `tsc --noEmit` (Playwright itself strips types without checking them, so type errors would otherwise slip through).

## Prettier

`npm run format:check` on CI keeps formatting out of code review. `eslint-config-prettier` turns off ESLint rules that would fight Prettier.
