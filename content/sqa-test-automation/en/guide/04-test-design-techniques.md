---
title: "Test design techniques"
summary: "Equivalence partitioning, boundary value analysis, decision tables, state transition and error guessing, each with a shop example."
---

> Exhaustive testing is impossible, so we pick inputs that are most likely to find bugs. These techniques are how you pick, and how you **explain** why you picked.

## Equivalence partitioning (EP)

Split inputs into groups that the system should treat the same way. Test **one value per group**.

Example: cart quantity allowed 1–10.

| Partition | Example value | Expected |
| --- | --- | --- |
| below range (invalid) | 0 | error |
| in range (valid) | 5 | accepted |
| above range (invalid) | 11 | error |
| not a number (invalid) | "abc" | error |

## Boundary value analysis (BVA)

Bugs love edges (`<` vs `<=`). Test **on** and **just around** each boundary.

For quantity 1–10: test **0, 1, 2** and **9, 10, 11**.

```text
   0 | 1  2 ........ 9  10 | 11
 invalid   valid range    invalid
```

EP picks the groups, BVA picks the edges. Use them together.

## Decision table

When the result depends on **combinations** of conditions.

Example: free delivery if order ≥ 1000 **and** the user is logged in, **or** a free-delivery coupon is used.

| Rule | R1 | R2 | R3 | R4 |
| --- | --- | --- | --- | --- |
| Order ≥ 1000 | Y | Y | N | N |
| Logged in | Y | N | Y | N |
| Coupon | – | N | N | Y |
| **Free delivery** | **Y** | **N** | **N** | **Y** |

Each column is a test case. The table also exposes missing rules ("what if a guest uses the coupon?").

## State transition

When behaviour depends on the **current state**. Order status is a classic:

```text
Pending ──confirm──► Confirmed ──ship──► Shipped ──deliver──► Delivered
   │                     │
   └──cancel──► Cancelled ◄┘
```

Test valid transitions (Pending → Confirmed) **and** invalid ones (Delivered → Pending should be blocked; cancelling a Shipped order should not be possible if the rule says so).

## Error guessing

Use experience. Things that often break:

- empty fields, only spaces, very long text, emoji, Bangla text
- double-clicking "Place order" (two orders?)
- back button after placing an order
- price 0, negative quantity, a coupon applied twice
- session expiring in the middle of checkout

## Use case and scenario testing

Write the flow a real user follows ("guest buys 2 items and pays cash on delivery"), then the alternative flows (out of stock, invalid phone, cancel at checkout).

## Which one when

- Input fields with ranges → EP + BVA
- Business rules with many conditions → decision table
- Status / workflow → state transition
- Anything → add error guessing on top
