---
title: "Command cheat sheet"
summary: "package.json এর install, run, filter, debug আর quality command, আর kit যে Playwright CLI flag use করে।"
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

## Debug আর report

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

## Environment variable (শুধু নাম)

| নাম | কাজ |
| --- | --- |
| `TEST_ENV` | `local`, `staging` বা `ci` preset |
| `BASE_URL`, `ADMIN_URL` | Preset URL override |
| `CUSTOMER_EMAIL`, `CUSTOMER_PASSWORD` | Setup project এর customer account |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin test এর staff account |
| `USE_DEMO_LOGIN` | Password না থাকলে demo এর one-click button use |
| `PLACE_ORDERS` | `false` হলে checkout test real order এর আগে থেমে যায় |
| `CI` | GitHub Actions set করে: blob reporter, 1 retry, 2 worker, `forbidOnly` |

## বেশি হাত দিতে হয় যে file এ

| কাজ | File |
| --- | --- |
| নতুন page | `src/pages/store/XPage.ts` + `src/fixtures/index.ts` এ register |
| নতুন product/term | `src/data/catalog.ts` |
| নতুন role | `src/config/env.ts` এর `authFile` + `tests/setup/auth.setup.ts` |
| নতুন browser | `playwright.config.ts` এ একটা project copy |
| Shard সংখ্যা | workflow এর `shardIndex` + `shardTotal` |
