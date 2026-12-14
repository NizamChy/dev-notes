---
title: "Interview talking points"
summary: "তোমার SQA আর automation কাজ কীভাবে present করবে: নিজের ভাষায় বলার point, script না।"
---

> মুখস্থ করে বলো না। Point গুলো বুঝে নিজের ভাষায় বলো, আর পারলে code বা report দেখাও।

## Q1. "তোমার SQA কাজ নিয়ে বলো" (এক মিনিট)

- আমি একটা e-commerce storefront আর তার admin panel test করি
- Manual: নতুন feature, exploratory testing, bug report, retesting
- Automation: critical flow এর জন্য Playwright (JavaScript), GitHub Actions এ চলে
- Storefront suite: homepage, cart, checkout, place order, আর একটা five-orders loop
- Admin suite: `.env` credential দিয়ে login, order create, order list এ verify

## Q2. ওই flow গুলো আগে কেন

- টাকা ওখানে: checkout ভাঙলে sale বন্ধ
- Stable আর প্রতিটা release এ repeat হয়, তাই automation দ্রুত লাভ দেয়
- যে feature page প্রতিটা sprint এ বদলায়, সেগুলো এখনো manually test করি

## Q3. Test এর structure

- Comment এ numbered section (open → add to cart → checkout → fill → place → verify), manual test case এর মতো পড়া যায়
- প্রতিটা step এর পর assertion (`toHaveURL`, `toBeVisible`, `toBeEnabled`, `toHaveValue`)
- প্রতিটা run এ unique data (`Date.now()`), `console.log` করা যাতে পরে order খুঁজে পাই
- আগে role আর label locator, UI তে থাকলে test ID

## Q4. Flakiness: কী শিখলাম

- প্রথম version এ "page update হতে দাও" আর headed mode এ দেখার জন্য `waitForTimeout` ছিল
- সমস্যা: slow দিনে কম, fast দিনে সময় নষ্ট
- ভালো উপায়: web-first assertion (`await expect(cartCount).toHaveText('1')`) বা `waitForResponse`
- Slow motion (`slowMo`, headed, maximised) শুধু demo তে রাখলাম
- Retry শুধু CI তে, first retry তে trace, তাই flaky failure এর সবসময় trace থাকে

## Q5. CI আর reporting

- Push আর pull request এ workflow: `npm ci` → browser install → `npx playwright test`
- Test fail করলেও HTML report artifact হিসেবে upload (`if: !cancelled()`)
- Secret GitHub Secrets থেকে, কখনো repo তে না; `.env` git-ignored
- CI তে `forbidOnly`, যাতে ভুলে থাকা `test.only` বাকিগুলো লুকাতে না পারে

## Q6. যে bug খুঁজে গর্বিত (নিজেরটা ready করো)

**STAR** use করো: Situation, Task, Action, Result।

- *Situation:* release এর আগে staging এ checkout
- *Task:* order flow এর regression
- *Action:* দেখলাম "Place order" এ double-click করলে দুইটা order হয়; 3/3 বার reproduce, video record, দুইটা order ID attach
- *Result:* developer প্রথম click এর পর button disable করল আর API idempotent করল; আমি এর জন্য একটা test যোগ করলাম

## Q7. পরের বার কী improve করবো

- Spec এর মাঝে duplicate locator দূর করতে Page Object Model
- `storageState` যাতে admin test একবার login করে
- Test data এর জন্য API দিয়ে setup/cleanup
- রাতে scheduled regression, আর প্রতিটা pull request এ দ্রুত smoke
- Order endpoint এর জন্য API test, pyramid এ নিচে
