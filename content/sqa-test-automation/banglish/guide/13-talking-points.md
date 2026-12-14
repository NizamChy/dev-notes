---
title: "Interview talking points"
summary: "Tomar SQA ar automation kaj kivabe present korbe: nijer bhashay bolar point, script na."
---

> Mukhosto kore bolo na. Point gulo bujhe nijer bhashay bolo, ar pare hole code ba report dekhao.

## Q1. "Tomar SQA kaj niye bolo" (ek minute)

- Ami ekta e-commerce storefront ar tar admin panel test kori
- Manual: notun feature, exploratory testing, bug report, retesting
- Automation: critical flow er jonno Playwright (JavaScript), GitHub Actions e chole
- Storefront suite: homepage, cart, checkout, place order, ar ekta five-orders loop
- Admin suite: `.env` credential diye login, order create, order list e verify

## Q2. Oi flow gulo age keno

- Taka okhane: checkout bhangle sale bondho
- Stable ar protita release e repeat hoy, tai automation druto labh dey
- Je feature page protita sprint e bodlay, segulo ekhono manually test kori

## Q3. Test er structure

- Comment e numbered section (open → add to cart → checkout → fill → place → verify), manual test case er moto pora jay
- Protita step er por assertion (`toHaveURL`, `toBeVisible`, `toBeEnabled`, `toHaveValue`)
- Protita run e unique data (`Date.now()`), `console.log` kora jate pore order khuje pai
- Age role ar label locator, UI te thakle test ID

## Q4. Flakiness: ki shikhlam

- Prothom version e "page update hote dao" ar headed mode e dekhar jonno `waitForTimeout` chilo
- Shomoshya: slow din e kom, fast din e shomoy noshto
- Bhalo upay: web-first assertion (`await expect(cartCount).toHaveText('1')`) ba `waitForResponse`
- Slow motion (`slowMo`, headed, maximised) shudhu demo te rakhlam
- Retry shudhu CI te, first retry te trace, tai flaky failure er shob shomoy trace thake

## Q5. CI ar reporting

- Push ar pull request e workflow: `npm ci` → browser install → `npx playwright test`
- Test fail korleo HTML report artifact hishebe upload (`if: !cancelled()`)
- Secret GitHub Secrets theke, kokhono repo te na; `.env` git-ignored
- CI te `forbidOnly`, jate bhule thaka `test.only` baki gulo lukate na pare

## Q6. Je bug khuje garbito (nijer ta ready koro)

**STAR** use koro: Situation, Task, Action, Result.

- *Situation:* release er age staging e checkout
- *Task:* order flow er regression
- *Action:* dekhlam "Place order" e double-click korle duita order hoy; 3/3 bar reproduce, video record, duita order ID attach
- *Result:* developer prothom click er por button disable korlo ar API idempotent korlo; ami er jonno ekta test jog korlam

## Q7. Porer bar ki improve korbo

- Spec er majhe duplicate locator dur korte Page Object Model
- `storageState` jate admin test ekbar login kore
- Test data er jonno API diye setup/cleanup
- Raat e scheduled regression, ar protita pull request e druto smoke
- Order endpoint er jonno API test, pyramid e niche
