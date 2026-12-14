---
title: "Command cheat sheet"
summary: "Install, run, filter, debug and quality commands from package.json, plus the Playwright CLI flags the kit relies on."
---

## Setup

```bash
npm install
npx playwright install chromium           # or: npm run install:browsers (adds --with-deps)
cp .env.example .env                       # optional for the demo, required for your own app
```

## Run

```bash
npm test                                   # playwright test: every project, headless
npm run test:storefront                    # --project=storefront
npm run test:admin                         # --project=admin
npx playwright test tests/storefront/bag.spec.ts
npx playwright test -g "places a COD order"
npx playwright test --shard=1/4            # what one CI shard runs
```

## Debug and report

```bash
npm run test:ui                            # UI mode
npm run test:headed                        # visible browser
npm run test:debug                         # Playwright Inspector
npm run report                             # playwright show-report
npm run codegen                            # playwright codegen
npx playwright merge-reports --reporter html ./all-blob-reports
```

## Quality

```bash
npm run lint          # eslint .
npm run lint:fix
npm run format        # prettier --write .
npm run format:check
npm run typecheck     # tsc --noEmit
```

## Environment variables (names only)

| Name | Purpose |
| --- | --- |
| `TEST_ENV` | `local`, `staging` or `ci` preset |
| `BASE_URL`, `ADMIN_URL` | Override the preset URLs |
| `CUSTOMER_EMAIL`, `CUSTOMER_PASSWORD` | Customer account for the setup project |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Staff account for admin tests |
| `USE_DEMO_LOGIN` | Use the demo's one-click buttons when no password is set |
| `PLACE_ORDERS` | `false` stops the checkout test before a real order |
| `CI` | Set by GitHub Actions: blob reporter, 1 retry, 2 workers, `forbidOnly` |

## Files you touch most

| Task | File |
| --- | --- |
| New page | `src/pages/store/XPage.ts` + register in `src/fixtures/index.ts` |
| New product/term | `src/data/catalog.ts` |
| New role | `authFile` in `src/config/env.ts` + `tests/setup/auth.setup.ts` |
| New browser | copy a project in `playwright.config.ts` |
| Shard count | `shardIndex` + `shardTotal` in the workflow |
