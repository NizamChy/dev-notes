---
title: "SDLC ar STLC"
summary: "Software lifecycle e testing kothay boshe, entry ar exit criteria shoho STLC er 6 ta phase, ar Agile e testing."
---

## SDLC protita phase ek line e

1. **Requirement** – ki banabo
2. **Design** – kivabe banabo
3. **Development** – code
4. **Testing** – check
5. **Deployment** – release
6. **Maintenance** – fix ar improve

Model gulo alada hoy phase gulo kivabe chole tar upor:

- **Waterfall:** ekta por ekta. Testing ashe deri te, tai deri te paoa bug dami.
- **V-Model:** protita development phase er ekta matching test phase ache (requirement ↔ acceptance test, design ↔ system/integration test, code ↔ unit test). Test planning age shuru hoy.
- **Agile (Scrum):** chhoto sprint (1–2 shoptah). Protita sprint e ekta chhoto ongsho design, build ar test hoy. QA team er bhetore, sheshe na.

```text
Requirement  ───────────────►  Acceptance testing
   High-level design  ─────►  System testing
      Low-level design  ───►  Integration testing
           Code  ──────────►  Unit testing
              (V-Model: left side builds, right side verifies)
```

## STLC: testing er lifecycle

| Phase | Ki koro | Output |
| --- | --- | --- |
| 1. Requirement analysis | story/spec poro, ki test kora jay list koro, proshno koro | proshner list, testable requirement |
| 2. Test planning | scope, approach, tool, manush, schedule, risk | test plan |
| 3. Test case design | scenario, test case lekho, test data ready koro | test case, test data |
| 4. Environment setup | staging server, test account, browser | ready environment, smoke test pass |
| 5. Test execution | case chalao, result log koro, bug report koro | execution report, bug report |
| 6. Test closure | summary, metrics, ki shikhlam | test summary report |

## Entry ar exit criteria

- **Entry criteria:** ekta phase shuru korar age ja shotti hote hobe. Execution er example: build staging e deploy, smoke test pass, test case review hoyeche.
- **Exit criteria:** shesh korar jonno ja shotti hote hobe. Example: shob critical case chalano hoyeche, kono open Critical/High bug nai, pass rate ≥ 95%.

**Keno:** exit criteria chhara "testing ki shesh?" ekta mot er bishoy. Criteria thakle eta checklist.

## Agile e testing

- QA backlog grooming e thake: story lekhar shomoy-i jiggesh kore "eta kivabe test korbo?"
- Protita story er **acceptance criteria** test case hoye jay
- **Definition of Done** e thake "tested, regression pass, jekhane mane hoy automate kora"
- Protita push e CI te automation chole, tai regression sprint er shesher jonno bose thake na
- **Shift-left:** age test koro (requirement review, UI er age API test). **Shift-right:** production nojore rakho (monitoring, log).
