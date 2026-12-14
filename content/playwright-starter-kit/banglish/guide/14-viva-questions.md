---
title: "Viva te ki jiggesh korte pare"
summary: "16 ta shombhabbo proshno ar uttorer mul kotha. Flashcard e practice korte paro."
---

| Proshno | Uttorer mul kotha |
| --- | --- |
| Page object keno? | Locator ar action ek jaygay; UI bodlale ekbar thik korlei hoy, spec user story er moto pora jay |
| `new XPage(page)` na kore fixture keno? | Boilerplate nei, lazy banano, proti test e nijer `page` er shathe ekta instance |
| `expectLoaded()` ki kore? | Ekta assertion je proman kore page render hoyeche; `goto()` shob shomoy eta call kore |
| `beforeEach` login na kore setup project keno? | Proti run e proti role ekbar login; test signed in obosthay shuru; fast ar flaky login kom |
| `storageState` e ki thake? | Context er cookie ar localStorage, JSON hishebe save, notun context e load |
| Setup e cookie assert keno? | Bhanga login khali state save korto, ar protiti test confusing bhabe fail korto |
| Storefront spec kivabe signed in hoy? | `customerTest` import kore, jeta `storageState` fixture ke customer file diye override kore |
| CSS er bodole `getByRole` keno? | User ja dekhe tai mele, styling bodlaleo tike, accessibility bug dhore |
| Web-first assertion ki? | `expect(locator)...` pass ba timeout na howa porjonto retry kore; sleep lage na |
| Local e retry 0, CI te 1 keno? | Local e flake dekha; CI te remote demo er network blip shamlano |
| `trace: 'on-first-retry'` keno? | Fail kora attempt er jonno puro trace, shob test trace korar khoroch chara |
| Sharding ki kore? | Test machine gulo te bhag kore; mot shomoy ≈ shobcheye slow shard |
| CI te blob reporter keno? | Blob report jora jay, HTML jay na. `merge-reports` ekta HTML report banay |
| `fail-fast: false` keno? | Onno shard cholte thake, tai ek run e shob failure dekha jay |
| Secret kivabe handle hoy? | Local e `.env` (git-ignored), CI te repository secret; shudhu `env.ts` `process.env` pore |
| Test data dhakka kivabe edano? | Unique tag shoho `buildShopper()`; proti flow e ek product; `PLACE_ORDERS` guard |
