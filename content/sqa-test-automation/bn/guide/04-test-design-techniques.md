---
title: "Test design technique"
summary: "Equivalence partitioning, boundary value analysis, decision table, state transition আর error guessing, প্রতিটার shop example সহ।"
---

> Exhaustive testing অসম্ভব, তাই আমরা এমন input বাছি যাতে bug পাওয়ার সম্ভাবনা বেশি। এই technique গুলো দিয়ে বাছাই করো, আর কেন বাছাই করলে তা **বুঝিয়ে বলো**।

## Equivalence partitioning (EP)

Input কে এমন group এ ভাগ করো যেগুলো system একইভাবে treat করে। **প্রতিটা group থেকে একটা value** test করো।

Example: cart quantity 1–10 allowed।

| Partition | Example value | Expected |
| --- | --- | --- |
| range এর নিচে (invalid) | 0 | error |
| range এর ভেতরে (valid) | 5 | accepted |
| range এর উপরে (invalid) | 11 | error |
| number না (invalid) | "abc" | error |

## Boundary value analysis (BVA)

Bug কিনারে থাকতে ভালোবাসে (`<` vs `<=`)। প্রতিটা boundary **উপরে** আর **ঠিক আশেপাশে** test করো।

Quantity 1–10 এর জন্য: **0, 1, 2** আর **9, 10, 11** test করো।

```text
   0 | 1  2 ........ 9  10 | 11
 invalid   valid range    invalid
```

EP group বাছে, BVA কিনারা বাছে। দুটো একসাথে use করো।

## Decision table

যখন result condition এর **combination** এর উপর নির্ভর করে।

Example: free delivery যদি order ≥ 1000 **এবং** user logged in, **অথবা** free-delivery coupon use করা হয়।

| Rule | R1 | R2 | R3 | R4 |
| --- | --- | --- | --- | --- |
| Order ≥ 1000 | Y | Y | N | N |
| Logged in | Y | N | Y | N |
| Coupon | – | N | N | Y |
| **Free delivery** | **Y** | **N** | **N** | **Y** |

প্রতিটা column একটা test case। Table টা miss হয়ে যাওয়া rule ও ধরিয়ে দেয় ("guest coupon use করলে কী হবে?")।

## State transition

যখন behaviour **current state** এর উপর নির্ভর করে। Order status classic example:

```text
Pending ──confirm──► Confirmed ──ship──► Shipped ──deliver──► Delivered
   │                     │
   └──cancel──► Cancelled ◄┘
```

Valid transition (Pending → Confirmed) **এবং** invalid গুলোও test করো (Delivered → Pending block হবে; rule বললে Shipped order cancel করা যাবে না)।

## Error guessing

Experience কাজে লাগাও। যা প্রায়ই ভাঙে:

- খালি field, শুধু space, অনেক লম্বা text, emoji, বাংলা text
- "Place order" এ double-click (দুইটা order?)
- order দেওয়ার পর back button
- price 0, negative quantity, একটা coupon দুইবার apply
- checkout এর মাঝখানে session expire

## Use case আর scenario testing

আসল user যে flow follow করে তা লেখো ("guest 2 টা item কিনে cash on delivery তে pay করে"), তারপর alternative flow (stock নেই, ভুল phone, checkout এ cancel)।

## কখন কোনটা

- Range ওয়ালা input field → EP + BVA
- অনেক condition ওয়ালা business rule → decision table
- Status / workflow → state transition
- যেকোনো কিছু → উপরে error guessing যোগ করো
