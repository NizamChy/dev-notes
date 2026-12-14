---
title: "Test cases and bug reports"
summary: "Scenario vs test case, the fields of a good test case, a bug report a developer can act on, severity vs priority and the bug life cycle."
---

## Scenario vs test case

- **Test scenario:** *what* to test, one line. "Verify a guest can place an order."
- **Test case:** *how*, step by step, with data and expected result.

One scenario usually becomes several test cases (valid phone, invalid phone, empty address...).

## A good test case

| Field | Example |
| --- | --- |
| ID | TC_CHK_004 |
| Title | Place order fails with an invalid phone number |
| Precondition | 1 product in cart, on the checkout page |
| Steps | 1. Fill name 2. Enter phone `12345` 3. Fill address 4. Click "Place order" |
| Test data | phone = `12345` |
| Expected result | error "Enter a valid phone number", no order created |
| Actual result | (filled during execution) |
| Status | Pass / Fail / Blocked |

Rules of thumb:

- One test case checks **one thing**
- Expected result must be **observable** ("error shown under the phone field"), not vague ("works fine")
- Anyone on the team should be able to run it without asking you

## A bug report a developer can act on

```text
Title:     Checkout: order is created twice when "Place order" is double-clicked
Env:       staging, Chrome 131, Windows 11
Build:     web v2.4.1
Steps:     1. Add any product to cart
           2. Go to checkout, fill valid details
           3. Double-click "Place order" quickly
Expected:  one order, button disabled after the first click
Actual:    two orders with different IDs appear in the admin panel
Severity:  High    Priority: High
Evidence:  screen recording, both order IDs, console/network log
```

**Why each part:** title says *where* and *what*; steps make it reproducible; expected vs actual shows the gap; environment rules out "works on my machine"; evidence saves the developer an hour.

## Severity vs priority

- **Severity** = how bad the impact is (set by QA, technical view)
- **Priority** = how soon to fix (set by product/lead, business view)

| | High priority | Low priority |
| --- | --- | --- |
| **High severity** | payment fails for everyone | crash on a page almost nobody visits |
| **Low severity** | brand name misspelled on the homepage | typo in an old help page |

## Bug life cycle

```text
New → Assigned → Open → Fixed → Retest → Verified → Closed
                   │                 │
                   │                 └─(still failing)─► Reopened → Assigned
                   └─► Rejected / Duplicate / Deferred / Not a bug
```

- **Rejected:** dev says it's expected behaviour (check the requirement together)
- **Deferred:** real bug, fixed in a later release
- **Reopened:** retest failed; add the new evidence

## Other test documents

- **Test plan:** scope, approach, schedule, risks, entry/exit criteria
- **RTM (Requirement Traceability Matrix):** maps each requirement to its test cases, so nothing is untested
- **Test summary report:** what ran, pass/fail numbers, open bugs, go/no-go recommendation
