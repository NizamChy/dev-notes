---
title: "SDLC আর STLC"
summary: "Software lifecycle এ testing কোথায় বসে, entry আর exit criteria সহ STLC এর 6 টা phase, আর Agile এ testing।"
---

## SDLC প্রতিটা phase এক লাইনে

1. **Requirement** – কী বানাবো
2. **Design** – কীভাবে বানাবো
3. **Development** – code
4. **Testing** – check
5. **Deployment** – release
6. **Maintenance** – fix আর improve

Model গুলো আলাদা হয় phase গুলো কীভাবে চলে তার উপর:

- **Waterfall:** একটার পর একটা। Testing আসে দেরিতে, তাই দেরিতে পাওয়া bug দামি।
- **V-Model:** প্রতিটা development phase এর একটা matching test phase আছে (requirement ↔ acceptance test, design ↔ system/integration test, code ↔ unit test)। Test planning আগে শুরু হয়।
- **Agile (Scrum):** ছোট sprint (1–2 সপ্তাহ)। প্রতিটা sprint এ একটা ছোট অংশ design, build আর test হয়। QA team এর ভেতরে, শেষে না।

```text
Requirement  ───────────────►  Acceptance testing
   High-level design  ─────►  System testing
      Low-level design  ───►  Integration testing
           Code  ──────────►  Unit testing
              (V-Model: left side builds, right side verifies)
```

## STLC: testing এর lifecycle

| Phase | কী করো | Output |
| --- | --- | --- |
| 1. Requirement analysis | story/spec পড়ো, কী test করা যায় list করো, প্রশ্ন করো | প্রশ্নের list, testable requirement |
| 2. Test planning | scope, approach, tool, মানুষ, schedule, risk | test plan |
| 3. Test case design | scenario, test case লেখো, test data ready করো | test case, test data |
| 4. Environment setup | staging server, test account, browser | ready environment, smoke test pass |
| 5. Test execution | case চালাও, result log করো, bug report করো | execution report, bug report |
| 6. Test closure | summary, metrics, কী শিখলাম | test summary report |

## Entry আর exit criteria

- **Entry criteria:** একটা phase শুরু করার আগে যা সত্যি হতে হবে। Execution এর example: build staging এ deploy, smoke test pass, test case review হয়েছে।
- **Exit criteria:** শেষ করার জন্য যা সত্যি হতে হবে। Example: সব critical case চালানো হয়েছে, কোনো open Critical/High bug নেই, pass rate ≥ 95%।

**কেন:** exit criteria ছাড়া "testing কি শেষ?" একটা মতের বিষয়। Criteria থাকলে এটা checklist।

## Agile এ testing

- QA backlog grooming এ থাকে: story লেখার সময়ই জিজ্ঞেস করে "এটা কীভাবে test করবো?"
- প্রতিটা story এর **acceptance criteria** test case হয়ে যায়
- **Definition of Done** এ থাকে "tested, regression pass, যেখানে মানায় automate করা"
- প্রতিটা push এ CI তে automation চলে, তাই regression sprint এর শেষের জন্য বসে থাকে না
- **Shift-left:** আগে test করো (requirement review, UI এর আগে API test)। **Shift-right:** production নজরে রাখো (monitoring, log)।
