---
title: "Test levels and test types"
summary: "Unit, integration, system, acceptance; smoke vs sanity vs regression; functional vs non-functional; black box vs white box."
---

## Four test levels

| Level | Tests | Who usually | Example on a storefront |
| --- | --- | --- | --- |
| **Unit** | one function/component alone | developer | `calculateTotal(items)` returns the right sum |
| **Integration** | modules talking to each other | dev / SQA | cart service saves to the database; checkout calls the order API |
| **System** | the whole app end to end | SQA | browse → add to cart → checkout → order placed |
| **Acceptance (UAT)** | does it meet the business need | client / product owner | the owner places a real-looking order and approves |

**Test pyramid:** many unit tests (fast, cheap), fewer integration/API tests, a small number of end-to-end UI tests (slow, more fragile). UI automation is valuable, but it is the top of the pyramid, not the whole thing.

```text
        /\        E2E UI  (few, slow)
       /  \
      /----\      API / integration
     /      \
    /--------\    Unit  (many, fast)
```

## Smoke vs sanity vs regression

| | Smoke | Sanity | Regression |
| --- | --- | --- | --- |
| Question | "Is the build stable enough to test at all?" | "Does this one fix/feature work?" | "Did the change break anything that used to work?" |
| Scope | wide and shallow | narrow and deep | wide and deep |
| When | every new build | after a small fix | before a release, after changes |
| Example | homepage loads, login works, add to cart works | coupon bug fixed → test coupons only | full cart, checkout, order, admin suite |

**Why automation helps most with regression:** regression is the same set of checks again and again. That is exactly what a machine does well.

## Functional vs non-functional

- **Functional:** *what* the system does. Add to cart, place order, admin creates a product.
- **Non-functional:** *how well* it does it.
  - Performance (load, stress, spike)
  - Security (auth, injection, access control)
  - Usability, accessibility
  - Compatibility (Chrome, Firefox, Safari, mobile)
  - Reliability

## Black box, white box, grey box

- **Black box:** you test inputs and outputs, no code knowledge. Most manual and UI testing.
- **White box:** you know the code, aim for statement/branch coverage. Mostly unit tests.
- **Grey box:** some inside knowledge (API, DB schema) guides black-box tests. Common for SQA who also checks the network tab or the database.

## A few more words interviewers use

- **Exploratory testing:** learn, design and execute at the same time, guided by a goal ("try to break the coupon field for 30 minutes").
- **Ad hoc testing:** unplanned, no documentation.
- **Retesting vs regression:** retesting checks that *this bug* is fixed; regression checks that the fix broke *nothing else*.
- **Positive vs negative testing:** valid input should work; invalid input should be rejected gracefully.
