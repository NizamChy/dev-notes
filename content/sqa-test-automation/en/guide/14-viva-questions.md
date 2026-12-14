---
title: "What a viva might ask"
summary: "20 likely questions with the key points of the answer. Practise them in the flashcards."
---

| Question | Key points of the answer |
| --- | --- |
| QA vs QC vs testing? | QA = process, prevent; QC = product, find; testing = executing and comparing actual vs expected (part of QC) |
| Verification vs validation? | Building it right (matches spec) vs building the right thing (meets the user's need) |
| Seven testing principles, name three | Shows presence not absence; exhaustive impossible; early testing; defect clustering; pesticide paradox; context dependent; absence-of-errors fallacy |
| STLC phases? | Requirement analysis → planning → case design → environment → execution → closure |
| Smoke vs sanity? | Smoke: wide, shallow, "is the build testable?"; sanity: narrow, deep, "does this fix work?" |
| Retesting vs regression? | Retesting: this bug is fixed; regression: nothing else broke |
| EP vs BVA? | EP: one value per group; BVA: values on and around the edges. Quantity 1–10 → 0,1,2,9,10,11 |
| When a decision table? | Output depends on combinations of conditions (discount rules) |
| Severity vs priority? | Severity = impact (QA); priority = urgency (business). Logo typo: low severity, high priority |
| Bug life cycle? | New → Assigned → Open → Fixed → Retest → Verified → Closed; Reopened, Rejected, Deferred, Duplicate |
| What makes a good bug report? | Clear title, env/build, steps, expected vs actual, severity, evidence |
| What to automate? | Stable, repeated, critical, data-heavy flows. Not changing UI, one-offs, captcha/OTP, visual judgement |
| Why Playwright? | Three engines, auto-wait, web-first assertions, trace viewer, parallel, codegen, API testing built in |
| Best locator? | Role + accessible name, then label/text, then test id; CSS/XPath last |
| Why avoid waitForTimeout? | Too short → flaky, too long → slow; wait for a condition instead |
| What is a flaky test and how do you fix it? | Passes and fails without code changes; reproduce with --repeat-each, read the trace, remove sleeps/shared data |
| What does trace: 'on-first-retry' do? | Records a trace only when a test is retried, so failures have full evidence without slowing every run |
| How do you keep credentials safe? | .env git-ignored, .env.example with names, GitHub Secrets on CI, never log them |
| storageState? | Saved cookies/localStorage after one login, reused by tests so they skip the login UI |
| 401 vs 403? | 401: not authenticated; 403: authenticated but not allowed |
