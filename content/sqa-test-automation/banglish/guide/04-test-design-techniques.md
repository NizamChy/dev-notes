---
title: "Test design technique"
summary: "Equivalence partitioning, boundary value analysis, decision table, state transition ar error guessing, protitar shop example shoho."
---

> Exhaustive testing oshombhob, tai amra emon input bachi jate bug paoar shombhabona beshi. Ei technique gulo diye bachai koro, ar keno bachhai korle ta **bujhiye bolo**.

## Equivalence partitioning (EP)

Input ke emon group e bhag koro jegulo system eki bhabe treat kore. **Protita group theke ekta value** test koro.

Example: cart quantity 1–10 allowed.

| Partition | Example value | Expected |
| --- | --- | --- |
| range er niche (invalid) | 0 | error |
| range er bhetore (valid) | 5 | accepted |
| range er upore (invalid) | 11 | error |
| number na (invalid) | "abc" | error |

## Boundary value analysis (BVA)

Bug kinare thakte bhalobashe (`<` vs `<=`). Protita boundary **upore** ar **thik ashepashe** test koro.

Quantity 1–10 er jonno: **0, 1, 2** ar **9, 10, 11** test koro.

```text
   0 | 1  2 ........ 9  10 | 11
 invalid   valid range    invalid
```

EP group bache, BVA kinara bache. Duita eki shathe use koro.

## Decision table

Jokhon result condition er **combination** er upor nirbhor kore.

Example: free delivery jodi order ≥ 1000 **ebong** user logged in, **othoba** free-delivery coupon use kora hoy.

| Rule | R1 | R2 | R3 | R4 |
| --- | --- | --- | --- | --- |
| Order ≥ 1000 | Y | Y | N | N |
| Logged in | Y | N | Y | N |
| Coupon | – | N | N | Y |
| **Free delivery** | **Y** | **N** | **N** | **Y** |

Protita column ekta test case. Table ta miss hoye jaoa rule o dhoriye dey ("guest coupon use korle ki hobe?").

## State transition

Jokhon behaviour **current state** er upor nirbhor kore. Order status classic example:

```text
Pending ──confirm──► Confirmed ──ship──► Shipped ──deliver──► Delivered
   │                     │
   └──cancel──► Cancelled ◄┘
```

Valid transition (Pending → Confirmed) **ebong** invalid gulo o test koro (Delivered → Pending block hobe; rule bolle Shipped order cancel kora jabe na).

## Error guessing

Experience kaje lagao. Ja prayi bhange:

- khali field, shudhu space, onek lomba text, emoji, Bangla text
- "Place order" e double-click (duita order?)
- order deyar por back button
- price 0, negative quantity, ekta coupon duibar apply
- checkout er majhkhane session expire

## Use case ar scenario testing

Asol user je flow follow kore ta lekho ("guest 2 ta item kine cash on delivery te pay kore"), tarpor alternative flow (stock nai, bhul phone, checkout e cancel).

## Kokhon konta

- Range wala input field → EP + BVA
- Onek condition wala business rule → decision table
- Status / workflow → state transition
- Je kono kichu → upore error guessing jog koro
