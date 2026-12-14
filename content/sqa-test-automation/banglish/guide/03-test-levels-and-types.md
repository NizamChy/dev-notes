---
title: "Test level ar test type"
summary: "Unit, integration, system, acceptance; smoke vs sanity vs regression; functional vs non-functional; black box vs white box."
---

## Charta test level

| Level | Ki test kore | Shadharonoto ke | Storefront e example |
| --- | --- | --- | --- |
| **Unit** | ekta function/component ekla | developer | `calculateTotal(items)` thik jogfol dey |
| **Integration** | module gulo eke oporer shathe kotha bole | dev / SQA | cart service database e save kore; checkout order API call kore |
| **System** | puro app end to end | SQA | browse → add to cart → checkout → order placed |
| **Acceptance (UAT)** | business er dorkar mete ki na | client / product owner | owner ekta asol-er moto order dey ar approve kore |

**Test pyramid:** onek unit test (fast, shosta), tar cheye kom integration/API test, alpo kichu end-to-end UI test (slow, beshi bhongur). UI automation dami, kintu eta pyramid er chura, puro ta na.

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
| Proshno | "Build ta ki test korar moto stable?" | "Ei ekta fix/feature ki kaj kore?" | "Change er karone ager kono kaj ki bhenge geche?" |
| Scope | choura, oggobhir | shoru, gobhir | choura, gobhir |
| Kokhon | protita notun build | chhoto fix er por | release er age, change er por |
| Example | homepage load, login, add to cart | coupon bug fix → shudhu coupon test | puro cart, checkout, order, admin suite |

**Regression e automation shobcheye kaje ashe keno:** regression mane eki check bar bar. Machine thik eita bhalo pare.

## Functional vs non-functional

- **Functional:** system *ki* kore. Add to cart, place order, admin product banay.
- **Non-functional:** *koto bhalo* kore.
  - Performance (load, stress, spike)
  - Security (auth, injection, access control)
  - Usability, accessibility
  - Compatibility (Chrome, Firefox, Safari, mobile)
  - Reliability

## Black box, white box, grey box

- **Black box:** input ar output test koro, code jana lage na. Beshirbhag manual ar UI testing.
- **White box:** code jano, statement/branch coverage lokkho. Mostly unit test.
- **Grey box:** kichu bhetorer gyan (API, DB schema) black-box test ke guide kore. Je SQA network tab ba database o dekhe, tar jonno common.

## Interviewer der aro kichu shobdo

- **Exploratory testing:** ekta goal dhore eki shathe shekha, design ar execute kora ("30 minute coupon field bhangar cheshta koro").
- **Ad hoc testing:** plan chhara, documentation chhara.
- **Retesting vs regression:** retesting check kore *ei bug* fix hoyeche ki na; regression check kore fix ta *ar kichu* bhangeni.
- **Positive vs negative testing:** valid input e kaj korbe; invalid input bhodro bhabe reject korbe.
