---
title: "Test case ar bug report"
summary: "Scenario vs test case, bhalo test case er field, emon bug report ja developer kaje lagate pare, severity vs priority ar bug life cycle."
---

## Scenario vs test case

- **Test scenario:** *ki* test korbe, ek line. "Guest order dite pare ki na verify koro."
- **Test case:** *kivabe*, step by step, data ar expected result shoho.

Ekta scenario theke shadharonoto kayekta test case hoy (valid phone, invalid phone, khali address...).

## Bhalo test case

| Field | Example |
| --- | --- |
| ID | TC_CHK_004 |
| Title | Invalid phone number diye place order fail kore |
| Precondition | cart e 1 ta product, checkout page e |
| Steps | 1. Name lekho 2. Phone `12345` dao 3. Address lekho 4. "Place order" e click |
| Test data | phone = `12345` |
| Expected result | "Enter a valid phone number" error, kono order toiri hoy na |
| Actual result | (execution er shomoy lekha hoy) |
| Status | Pass / Fail / Blocked |

Kichu niyom:

- Ekta test case **ekta jinish** check kore
- Expected result **dekha jay emon** hote hobe ("phone field er niche error"), osposhto na ("thik moto kaj kore")
- Team er je keu tomake jiggesh na kore eta chalate parbe

## Emon bug report ja developer kaje lagate pare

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

**Protita ongsho keno:** title bole *kothay* ar *ki*; step diye reproduce kora jay; expected vs actual gap ta dekhay; environment "amar machine e to chole" baad dey; evidence developer er ek ghonta bachay.

## Severity vs priority

- **Severity** = impact koto kharap (QA set kore, technical dristi)
- **Priority** = koto taratari fix (product/lead set kore, business dristi)

| | High priority | Low priority |
| --- | --- | --- |
| **High severity** | shobar jonno payment fail | prai keu jay na emon page e crash |
| **Low severity** | homepage e brand name er banan bhul | purono help page e typo |

## Bug life cycle

```text
New → Assigned → Open → Fixed → Retest → Verified → Closed
                   │                 │
                   │                 └─(still failing)─► Reopened → Assigned
                   └─► Rejected / Duplicate / Deferred / Not a bug
```

- **Rejected:** dev bole eta expected behaviour (requirement eki shathe check koro)
- **Deferred:** asol bug, porer release e fix hobe
- **Reopened:** retest fail; notun evidence jog koro

## Onnanno test document

- **Test plan:** scope, approach, schedule, risk, entry/exit criteria
- **RTM (Requirement Traceability Matrix):** protita requirement ke tar test case er shathe milay, jate kichu untested na thake
- **Test summary report:** ki chalano holo, pass/fail shonkha, open bug, go/no-go recommendation
