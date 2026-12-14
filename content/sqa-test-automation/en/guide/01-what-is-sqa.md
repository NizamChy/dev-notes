---
title: "What SQA is: QA vs QC vs testing"
summary: "Quality is a process, not a final check. The three words, the seven testing principles and what an SQA engineer actually does."
---

> SQA (Software Quality Assurance) is everything a team does so that bugs are **prevented**, **found early** and **not repeated**. Testing is only one part of it.

## Three words people mix up

| | QA (Quality Assurance) | QC (Quality Control) | Testing |
| --- | --- | --- | --- |
| Focus | the **process** | the **product** | running the software |
| Goal | prevent defects | find defects | find defects in a specific build |
| When | the whole lifecycle | after something is built | during the test phase |
| Example | review checklists, coding standards, CI rules | code review, inspecting a release | running the checkout test cases |

- QA asks: "Is our way of building software good enough that bugs are rare?"
- QC asks: "Does this thing we built meet the requirement?"
- Testing is the main activity inside QC: execute, compare actual vs expected, report.

**Why it matters in an interview:** if you only say "I click around and find bugs", you sound like a tester. If you also talk about process (review, test plan, CI gate, regression suite), you sound like an SQA engineer.

## Error, defect, failure

- **Error (mistake):** a human writes the wrong logic (e.g. `>` instead of `>=`).
- **Defect (bug, fault):** that mistake living in the code.
- **Failure:** the defect runs and the user sees wrong behaviour (a 10-item cart gets no discount).

Not every defect causes a failure; some code paths are never hit. That is why coverage matters.

## The seven testing principles (ISTQB)

1. **Testing shows the presence of defects, not their absence.** "No bugs found" does not mean "no bugs".
2. **Exhaustive testing is impossible.** You choose; that is why test design techniques exist (section 4).
3. **Early testing saves money.** A wrong requirement caught in review costs minutes; caught in production it costs a hotfix.
4. **Defects cluster.** A few modules (checkout, payment) usually hold most bugs. Test them harder.
5. **Pesticide paradox.** The same tests over and over stop finding new bugs. Update and add tests.
6. **Testing is context dependent.** A storefront and a banking app need different depth.
7. **Absence-of-errors fallacy.** Bug-free software that solves the wrong problem is still useless.

## What an SQA engineer does day to day

- Reads requirements and asks questions before code is written
- Writes test scenarios and test cases
- Tests new features manually, explores edge cases
- Reports bugs clearly and re-tests fixes
- Keeps a regression suite, and automates the stable, repeated parts
- Watches CI results and fixes or flags flaky tests
- Gives a release a "go / no-go" with evidence

## Verification vs validation

- **Verification:** "Are we building the product right?" (matches the spec; reviews, walkthroughs)
- **Validation:** "Are we building the right product?" (meets the user's real need; UAT)
