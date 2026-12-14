---
title: "Viva te ki jiggesh korte pare"
summary: "20 ta shombhabbo proshno ar uttorer main point. Flashcard e practice korte paro."
---

| Proshno | Uttorer main point |
| --- | --- |
| QA vs QC vs testing? | QA = process, thamano; QC = product, khuja; testing = chalano ar actual vs expected milano (QC er ongsho) |
| Verification vs validation? | Thik bhabe banano (spec mile) vs thik jinish banano (user er dorkar mete) |
| 7 testing principle, tinta bolo | Presence dekhay absence na; exhaustive oshombhob; early testing; defect clustering; pesticide paradox; context dependent; absence-of-errors fallacy |
| STLC phase? | Requirement analysis → planning → case design → environment → execution → closure |
| Smoke vs sanity? | Smoke: choura, oggobhir, "build ki testable?"; sanity: shoru, gobhir, "ei fix ki kaj kore?" |
| Retesting vs regression? | Retesting: ei bug fix hoyeche; regression: ar kichu bhangeni |
| EP vs BVA? | EP: protita group e ekta value; BVA: kinarar upor ar ashepashe. Quantity 1–10 → 0,1,2,9,10,11 |
| Decision table kokhon? | Output condition er combination er upor nirbhor kore (discount rule) |
| Severity vs priority? | Severity = impact (QA); priority = joruri (business). Logo typo: low severity, high priority |
| Bug life cycle? | New → Assigned → Open → Fixed → Retest → Verified → Closed; Reopened, Rejected, Deferred, Duplicate |
| Bhalo bug report e ki thake? | Porishkar title, env/build, step, expected vs actual, severity, evidence |
| Ki automate korbe? | Stable, repeat hoy, critical, data-heavy flow. Bodlate thaka UI, ekbarer test, captcha/OTP, visual bichar na |
| Playwright keno? | Tinta engine, auto-wait, web-first assertion, trace viewer, parallel, codegen, built-in API testing |
| Shobcheye bhalo locator? | Role + accessible name, tarpor label/text, tarpor test id; CSS/XPath shesh e |
| waitForTimeout keno edabe? | Kom hole flaky, beshi hole slow; condition er jonno wait koro |
| Flaky test ki ar kivabe fix? | Code na bodleo kokhono pass kokhono fail; --repeat-each diye reproduce, trace poro, sleep/shared data dur koro |
| trace: 'on-first-retry' ki kore? | Shudhu retry holei trace record, tai protita run slow na kore failure er puro proman thake |
| Credential kivabe safe rakho? | .env git-ignored, nam shoho .env.example, CI te GitHub Secrets, kokhono log na |
| storageState? | Ekbar login er por save kora cookies/localStorage, test reuse kore login UI skip kore |
| 401 vs 403? | 401: authenticated na; 403: authenticated kintu allowed na |
