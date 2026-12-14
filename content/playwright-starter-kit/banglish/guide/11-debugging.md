---
title: "Debugging: UI mode, inspector, trace viewer, codegen"
summary: "Local e test fail hole kon tool dhorbe, ar merge kora report theke CI failure kivabe porbe."
---

| Tool | Command | Kokhon |
| --- | --- | --- |
| UI mode | `npm run test:ui` | Test lekha ba thik kora: watch mode, protiti step e time-travel, locator pick |
| Headed | `npm run test:headed` | Shudhu browser ta dekhte chao |
| Inspector | `npm run test:debug` | Ek ek action kore egono, live locator try |
| HTML report | `npm run report` | Run er por: protiti test er error, screenshot, video, trace |
| Codegen | `npm run codegen` | Click record kore bhalo locator khuje ber kora |

## Run chhoto kora

```bash
npx playwright test tests/storefront/bag.spec.ts     # one file
npx playwright test -g "places a COD order"          # by title
npm run test:storefront                              # one project (setup still runs first)
```

## Trace viewer

Config `trace: 'on-first-retry'` diye trace record kore. Trace e thake protiti action, tar age ar pore DOM snapshot, console log ar network call. HTML report theke khule test ta video er moto scroll kora jay, kintu real DOM shoho.

Local e retry 0, tai default e trace record hoy na. Lagle `--trace on` diye chalao (Playwright er standard CLI flag).

## Test shudhu CI te fail kore

1. Run er summary page theke `playwright-report` artifact download kore `index.html` kholo (ba `npx playwright show-report path/to/playwright-report`).
2. Fail kora test, tarpor retry kora attempt er trace kholo.
3. README er shadharon karon: alada `BASE_URL`, secret missing, ba environment bhede alada data.

## Codegen shudhu shuru

Codegen action record kore locator suggest kore, thik `getByRole` khujte darun. Kintu output kit-style code na: locator page object e newa, raw value `src/data` diye bodlano, ar spec e ashol assertion jog kora lage.

## Test flaky hole

- Sleep diyo na (ESLint atkabe), retry o barieo na. Missing wait ta khojo: ekta `toBeVisible`, ekta `toHaveURL`, ba click er age banano `waitForResponse`.
- Dekho test shared data er upor nirbhor kore kina (stock, onno run er order). `addAnyInStockSize()` thik ei karone ache.
