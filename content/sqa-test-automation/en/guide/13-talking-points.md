---
title: "Interview talking points"
summary: "How to present your SQA and automation work: points to say in your own words, not a script."
---

> Don't recite from memory. Understand the points, say them in your own words, and show the code or a report if you can.

## Q1. "Tell me about your SQA work" (one minute)

- I test an e-commerce storefront and its admin panel
- Manual: new features, exploratory testing, bug reports, retesting
- Automation: Playwright (JavaScript) for the critical flows, run on GitHub Actions
- Storefront suite: homepage, cart, checkout, place order, and a five-orders loop
- Admin suite: login from `.env` credentials, create an order, verify it in the order list

## Q2. Why those flows first

- They are where the money is: if checkout breaks, sales stop
- They are stable and repeated every release, so automation pays back fast
- Feature pages that change every sprint I still test manually

## Q3. How a test is structured

- Numbered sections in comments (open → add to cart → checkout → fill → place → verify), reads like a manual test case
- Assertion after every step (`toHaveURL`, `toBeVisible`, `toBeEnabled`, `toHaveValue`)
- Unique data per run (`Date.now()`), logged with `console.log` so I can find the order later
- Role and label locators first, test IDs where the UI has them

## Q4. Flakiness: what I learned

- Early versions used `waitForTimeout` to "let the page update" and for watching in headed mode
- Problem: too short on a slow day, wasted time on a fast day
- Better: web-first assertions (`await expect(cartCount).toHaveText('1')`) or `waitForResponse`
- Kept slow motion (`slowMo`, headed, maximised) only for demos
- Retries on CI only, trace on first retry, so a flaky failure always has a trace

## Q5. CI and reporting

- Workflow on push and pull request: `npm ci` → install browsers → `npx playwright test`
- HTML report uploaded as an artifact even when tests fail (`if: !cancelled()`)
- Secrets from GitHub Secrets, never in the repo; `.env` is git-ignored
- `forbidOnly` on CI so a forgotten `test.only` cannot hide the rest

## Q6. A bug I am proud of finding (prepare your own)

Use **STAR**: Situation, Task, Action, Result.

- *Situation:* checkout on staging before a release
- *Task:* regression of the order flow
- *Action:* noticed double-clicking "Place order" created two orders; reproduced 3/3, recorded video, attached both order IDs
- *Result:* developers disabled the button after the first click and made the API idempotent; I added a test for it

## Q7. What I would improve next

- Page Object Model to remove duplicated locators between specs
- `storageState` so admin tests log in once
- API setup/cleanup for test data
- Nightly scheduled regression, plus a quick smoke on every pull request
- API tests for the order endpoints, lower in the pyramid
