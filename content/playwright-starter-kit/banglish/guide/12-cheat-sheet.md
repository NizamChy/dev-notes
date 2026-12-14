---
title: "Command cheat sheet"
summary: "package.json er install, run, filter, debug ar quality command, ar kit je Playwright CLI flag use kore."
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

## Debug ar report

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

## Environment variable (shudhu naam)

| Naam | Kaj |
| --- | --- |
| `TEST_ENV` | `local`, `staging` ba `ci` preset |
| `BASE_URL`, `ADMIN_URL` | Preset URL override |
| `CUSTOMER_EMAIL`, `CUSTOMER_PASSWORD` | Setup project er customer account |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin test er staff account |
| `USE_DEMO_LOGIN` | Password na thakle demo er one-click button use |
| `PLACE_ORDERS` | `false` hole checkout test real order er age theme jay |
| `CI` | GitHub Actions set kore: blob reporter, 1 retry, 2 worker, `forbidOnly` |

## Beshi hat dite hoy je file e

| Kaj | File |
| --- | --- |
| Notun page | `src/pages/store/XPage.ts` + `src/fixtures/index.ts` e register |
| Notun product/term | `src/data/catalog.ts` |
| Notun role | `src/config/env.ts` er `authFile` + `tests/setup/auth.setup.ts` |
| Notun browser | `playwright.config.ts` e ekta project copy |
| Shard shonkha | workflow er `shardIndex` + `shardTotal` |
