---
title: "Viva তে কী জিজ্ঞেস করতে পারে"
summary: "20 টা সম্ভাব্য প্রশ্ন আর উত্তরের main point। Flashcard এ practice করতে পারো।"
---

| প্রশ্ন | উত্তরের main point |
| --- | --- |
| QA vs QC vs testing? | QA = process, থামানো; QC = product, খোঁজা; testing = চালানো আর actual vs expected মেলানো (QC এর অংশ) |
| Verification vs validation? | ঠিকভাবে বানানো (spec মেলে) vs ঠিক জিনিস বানানো (user এর দরকার মেটায়) |
| 7 testing principle, তিনটা বলো | Presence দেখায় absence না; exhaustive অসম্ভব; early testing; defect clustering; pesticide paradox; context dependent; absence-of-errors fallacy |
| STLC phase? | Requirement analysis → planning → case design → environment → execution → closure |
| Smoke vs sanity? | Smoke: চওড়া, অগভীর, "build কি testable?"; sanity: সরু, গভীর, "এই fix কি কাজ করে?" |
| Retesting vs regression? | Retesting: এই bug fix হয়েছে; regression: আর কিছু ভাঙেনি |
| EP vs BVA? | EP: প্রতিটা group এ একটা value; BVA: কিনারার উপর আর আশেপাশে। Quantity 1–10 → 0,1,2,9,10,11 |
| Decision table কখন? | Output condition এর combination এর উপর নির্ভর করে (discount rule) |
| Severity vs priority? | Severity = impact (QA); priority = জরুরি (business)। Logo typo: low severity, high priority |
| Bug life cycle? | New → Assigned → Open → Fixed → Retest → Verified → Closed; Reopened, Rejected, Deferred, Duplicate |
| ভালো bug report এ কী থাকে? | পরিষ্কার title, env/build, step, expected vs actual, severity, evidence |
| কী automate করবে? | Stable, repeat হয়, critical, data-heavy flow। বদলাতে থাকা UI, একবারের test, captcha/OTP, visual বিচার না |
| Playwright কেন? | তিনটা engine, auto-wait, web-first assertion, trace viewer, parallel, codegen, built-in API testing |
| সবচেয়ে ভালো locator? | Role + accessible name, তারপর label/text, তারপর test id; CSS/XPath শেষে |
| waitForTimeout কেন এড়াবে? | কম হলে flaky, বেশি হলে slow; condition এর জন্য wait করো |
| Flaky test কী আর কীভাবে fix? | Code না বদলেও কখনো pass কখনো fail; --repeat-each দিয়ে reproduce, trace পড়ো, sleep/shared data দূর করো |
| trace: 'on-first-retry' কী করে? | শুধু retry হলেই trace record, তাই প্রতিটা run slow না করে failure এর পুরো প্রমাণ থাকে |
| Credential কীভাবে safe রাখো? | .env git-ignored, নাম সহ .env.example, CI তে GitHub Secrets, কখনো log না |
| storageState? | একবার login এর পর save করা cookies/localStorage, test reuse করে login UI skip করে |
| 401 vs 403? | 401: authenticated না; 403: authenticated কিন্তু allowed না |
