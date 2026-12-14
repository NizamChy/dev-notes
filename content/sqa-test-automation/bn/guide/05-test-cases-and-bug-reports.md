---
title: "Test case আর bug report"
summary: "Scenario vs test case, ভালো test case এর field, এমন bug report যা developer কাজে লাগাতে পারে, severity vs priority আর bug life cycle।"
---

## Scenario vs test case

- **Test scenario:** *কী* test করবে, এক লাইন। "Guest order দিতে পারে কি না verify করো।"
- **Test case:** *কীভাবে*, step by step, data আর expected result সহ।

একটা scenario থেকে সাধারণত কয়েকটা test case হয় (valid phone, invalid phone, খালি address...)।

## ভালো test case

| Field | Example |
| --- | --- |
| ID | TC_CHK_004 |
| Title | Invalid phone number দিয়ে place order fail করে |
| Precondition | cart এ 1 টা product, checkout page এ |
| Steps | 1. Name লেখো 2. Phone `12345` দাও 3. Address লেখো 4. "Place order" এ click |
| Test data | phone = `12345` |
| Expected result | "Enter a valid phone number" error, কোনো order তৈরি হয় না |
| Actual result | (execution এর সময় লেখা হয়) |
| Status | Pass / Fail / Blocked |

কিছু নিয়ম:

- একটা test case **একটা জিনিস** check করে
- Expected result **দেখা যায় এমন** হতে হবে ("phone field এর নিচে error"), অস্পষ্ট না ("ঠিকমতো কাজ করে")
- Team এর যে কেউ তোমাকে জিজ্ঞেস না করে এটা চালাতে পারবে

## এমন bug report যা developer কাজে লাগাতে পারে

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

**প্রতিটা অংশ কেন:** title বলে *কোথায়* আর *কী*; step দিয়ে reproduce করা যায়; expected vs actual gap টা দেখায়; environment "আমার machine এ তো চলে" বাদ দেয়; evidence developer এর এক ঘণ্টা বাঁচায়।

## Severity vs priority

- **Severity** = impact কত খারাপ (QA set করে, technical দৃষ্টি)
- **Priority** = কত তাড়াতাড়ি fix (product/lead set করে, business দৃষ্টি)

| | High priority | Low priority |
| --- | --- | --- |
| **High severity** | সবার জন্য payment fail | প্রায় কেউ যায় না এমন page এ crash |
| **Low severity** | homepage এ brand name এর বানান ভুল | পুরনো help page এ typo |

## Bug life cycle

```text
New → Assigned → Open → Fixed → Retest → Verified → Closed
                   │                 │
                   │                 └─(still failing)─► Reopened → Assigned
                   └─► Rejected / Duplicate / Deferred / Not a bug
```

- **Rejected:** dev বলে এটা expected behaviour (requirement একসাথে check করো)
- **Deferred:** আসল bug, পরের release এ fix হবে
- **Reopened:** retest fail; নতুন evidence যোগ করো

## অন্যান্য test document

- **Test plan:** scope, approach, schedule, risk, entry/exit criteria
- **RTM (Requirement Traceability Matrix):** প্রতিটা requirement কে তার test case এর সাথে মেলায়, যাতে কিছু untested না থাকে
- **Test summary report:** কী চালানো হলো, pass/fail সংখ্যা, open bug, go/no-go recommendation
