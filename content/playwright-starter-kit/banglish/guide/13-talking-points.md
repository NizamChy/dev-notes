---
title: "Interview talking points"
summary: "SQA / automation interview e kit ta kivabe bolbe: panch ta topic, point akare, script na."
---

> Mukhosto bolo na. Point gulo bujho, nijer bhashay bolo, ar screen share korte parle code khule dekhao.

## Q1. Ek minute e kit ta

- Playwright + TypeScript E2E starter kit, je kono web project e copy korar jonno
- Ekta real Next.js shop demo er upor 20 ta chalu test: storefront ar alada admin
- Page object, custom fixture, ekbar-login setup, test data builder, typed env config
- GitHub Actions: lint job, 4 shard, merge kora HTML report

## Q2. Framework er gothon

- `src/` framework, `tests/` shudhu scenario
- `BasePage` e `path`, `goto()` ar `expectLoaded()`; `StorePage` header component jog kore, `AdminPage` sidebar
- Page object: locator + user action. Business assertion spec e thake
- Fixture page object inject kore (`async ({ bag, checkout, shopper }) => ...`), lazy, proti test e
- Ekta file `process.env` pore; baki shob typed `env` use kore

## Q3. Authentication

- Ekta `setup` project, onno project gulo er upor nirbhor kore
- Real UI diye proti role ekbar login, `storageState` save `.auth/*.json` e (git-ignored)
- Cookie save hoyeche kina assert kore, tai bhanga login setup e e jore fail kore
- Admin project config e staff session load kore; storefront default e guest, `customerTest` diye opt in
- Run fast, flaky login kom; login nije o `auth.spec.ts` e test hoy

## Q4. Stability (flaky test kivabe thekai)

- Role/label locator, CSS class na; mobile/desktop duplicate er jonno `filter({ visible: true })`
- Retry kora web-first assertion; ESLint `waitForTimeout` ar `force: true` atkay, missing `await` dhore
- Independent test: fresh context, `buildShopper()` theke unique data, proti flow e ek product
- Shared demo stock: `addAnyInStockSize()` cached page na, server response bishshash kore
- Local e retry 0 (flake dekha), CI te 1 (network blip); first retry te trace

## Q5. CI

- 4 machine e `--shard=N/4`, `fail-fast: false`
- Protiti shard `blob` report likhe; merge job `merge-reports` diye ekta HTML artifact banay
- `if: !cancelled()` diye upload, tai fail kora run eo report thake
- URL variable e, password secret e; CI te `PLACE_ORDERS` off tai run real order banay na
- `concurrency` eki branch er purono run cancel kore

## Shot shima (ora jiggesh korar age e bolo)

- Shudhu Chromium, CI fast rakhte; onno browser ekta project block dure
- Ekhono API test layer nei; setup data UI diye jay
- Test shared public demo te chole, tai data niche bodle jete pare; kit eta shamlay, alada test environment hole shomossha ta thakto na
