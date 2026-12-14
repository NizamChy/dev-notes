---
title: "SDLC and STLC"
summary: "Where testing sits in the software lifecycle, the six STLC phases with entry and exit criteria, and testing in Agile."
---

## SDLC in one line per phase

1. **Requirement** – what to build
2. **Design** – how to build it
3. **Development** – code
4. **Testing** – check it
5. **Deployment** – release it
6. **Maintenance** – fix and improve

Models differ in how these phases flow:

- **Waterfall:** one after another. Testing comes late, so bugs found late are expensive.
- **V-Model:** every development phase has a matching test phase (requirement ↔ acceptance test, design ↔ system/integration test, code ↔ unit test). Test planning starts early.
- **Agile (Scrum):** short sprints (1–2 weeks). Each sprint designs, builds and tests a small slice. QA is inside the team, not at the end.

```text
Requirement  ───────────────►  Acceptance testing
   High-level design  ─────►  System testing
      Low-level design  ───►  Integration testing
           Code  ──────────►  Unit testing
              (V-Model: left side builds, right side verifies)
```

## STLC: the testing lifecycle

| Phase | What you do | Output |
| --- | --- | --- |
| 1. Requirement analysis | read the story/spec, list what is testable, ask questions | list of questions, testable requirements |
| 2. Test planning | scope, approach, tools, people, schedule, risks | test plan |
| 3. Test case design | write scenarios, test cases, prepare test data | test cases, test data |
| 4. Environment setup | staging server, test accounts, browsers | ready environment, smoke test passed |
| 5. Test execution | run cases, log results, report bugs | execution report, bug reports |
| 6. Test closure | summary, metrics, lessons learned | test summary report |

## Entry and exit criteria

- **Entry criteria:** what must be true before a phase starts. Example for execution: build deployed to staging, smoke test passes, test cases reviewed.
- **Exit criteria:** what must be true to finish. Example: all critical cases run, no open Critical/High bugs, pass rate ≥ 95%.

**Why:** without exit criteria, "are we done testing?" becomes an opinion. With them it is a checklist.

## Testing in Agile

- QA joins backlog grooming: asks "how will we test this?" while the story is written
- **Acceptance criteria** on each story become test cases
- **Definition of Done** includes "tested, regression passed, automated where it makes sense"
- Automation runs in CI on every push, so regression does not wait for the end of the sprint
- **Shift-left:** test earlier (review requirements, API tests before UI). **Shift-right:** watch production (monitoring, logs).
