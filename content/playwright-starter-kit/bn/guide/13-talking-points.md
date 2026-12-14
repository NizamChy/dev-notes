---
title: "Interview talking points"
summary: "SQA / automation interview এ kit টা কীভাবে বলবে: পাঁচটা topic, point আকারে, script না।"
---

> মুখস্থ বলো না। Point গুলো বোঝো, নিজের ভাষায় বলো, আর screen share করতে পারলে code খুলে দেখাও।

## Q1. এক মিনিটে kit টা

- Playwright + TypeScript E2E starter kit, যেকোনো web project এ copy করার জন্য
- একটা real Next.js shop demo এর উপর 20টা চালু test: storefront আর আলাদা admin
- Page object, custom fixture, একবার-login setup, test data builder, typed env config
- GitHub Actions: lint job, 4 shard, merge করা HTML report

## Q2. Framework এর গঠন

- `src/` framework, `tests/` শুধু scenario
- `BasePage` এ `path`, `goto()` আর `expectLoaded()`; `StorePage` header component যোগ করে, `AdminPage` sidebar
- Page object: locator + user action। Business assertion spec এ থাকে
- Fixture page object inject করে (`async ({ bag, checkout, shopper }) => ...`), lazy, প্রতি test এ
- একটা file `process.env` পড়ে; বাকি সব typed `env` use করে

## Q3. Authentication

- একটা `setup` project, অন্য project গুলো এর উপর নির্ভর করে
- Real UI দিয়ে প্রতি role একবার login, `storageState` save `.auth/*.json` এ (git-ignored)
- Cookie save হয়েছে কিনা assert করে, তাই ভাঙা login setup এই জোরে fail করে
- Admin project config এ staff session load করে; storefront default এ guest, `customerTest` দিয়ে opt in
- Run fast, flaky login কম; login নিজেও `auth.spec.ts` এ test হয়

## Q4. Stability (flaky test কীভাবে ঠেকাই)

- Role/label locator, CSS class না; mobile/desktop duplicate এর জন্য `filter({ visible: true })`
- Retry করা web-first assertion; ESLint `waitForTimeout` আর `force: true` আটকায়, missing `await` ধরে
- Independent test: fresh context, `buildShopper()` থেকে unique data, প্রতি flow এ এক product
- Shared demo stock: `addAnyInStockSize()` cached page না, server response বিশ্বাস করে
- Local এ retry 0 (flake দেখা), CI তে 1 (network blip); first retry তে trace

## Q5. CI

- 4 machine এ `--shard=N/4`, `fail-fast: false`
- প্রতিটা shard `blob` report লেখে; merge job `merge-reports` দিয়ে একটা HTML artifact বানায়
- `if: !cancelled()` দিয়ে upload, তাই fail করা run এও report থাকে
- URL variable এ, password secret এ; CI তে `PLACE_ORDERS` off তাই run real order বানায় না
- `concurrency` একই branch এর পুরনো run cancel করে

## সৎ সীমা (ওরা জিজ্ঞেস করার আগেই বলো)

- শুধু Chromium, CI fast রাখতে; অন্য browser একটা project block দূরে
- এখনো API test layer নেই; setup data UI দিয়ে যায়
- Test shared public demo তে চলে, তাই data নিচে বদলে যেতে পারে; kit এটা সামলায়, আলাদা test environment হলে সমস্যাটা থাকত না
