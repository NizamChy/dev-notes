---
title: "SQA ki: QA vs QC vs testing"
summary: "Quality ekta process, shesh muhurter check na. Tinta shobdo, testing er 7 ta principle ar ekjon SQA engineer asole ki kore."
---

> SQA (Software Quality Assurance) holo team er shob kaj jeta diye bug **thamano** hoy, **age dhora** hoy ar **abar na hoy**. Testing tar ekta ongsho matro.

## Tinta shobdo jegulo manush guliye fele

| | QA (Quality Assurance) | QC (Quality Control) | Testing |
| --- | --- | --- | --- |
| Focus | **process** | **product** | software chalano |
| Lokkho | defect thamano | defect khuja | nirdishto build e defect khuja |
| Kokhon | puro lifecycle jure | kichu banano hoye gele | test phase e |
| Example | review checklist, coding standard, CI rule | code review, release inspect kora | checkout er test case chalano |

- QA jiggesh kore: "Amader software banano er dhoron ki emon je bug kom hoy?"
- QC jiggesh kore: "Ja banalam ta ki requirement mile?"
- Testing holo QC er bhetor main kaj: chalao, actual vs expected milao, report koro.

**Interview e keno dorkar:** jodi shudhu bolo "ami click kore bug khuji", tumi tester er moto shonabe. Jodi process niyeo bolo (review, test plan, CI gate, regression suite), tahole SQA engineer er moto shonabe.

## Error, defect, failure

- **Error (mistake):** manush bhul logic lekhe (jemon `>=` er jaygay `>`).
- **Defect (bug, fault):** sei bhul ta code e theke jay.
- **Failure:** defect ta run hoy ar user bhul behaviour dekhe (10 item er cart e discount pay na).

Protita defect failure ghotay na; kichu code path kokhono cholei na. Tai coverage important.

## Testing er 7 ta principle (ISTQB)

1. **Testing defect er upasthiti dekhay, onupasthiti na.** "Kono bug pai nai" mane "bug nai" na.
2. **Exhaustive testing oshombhob.** Tomake bachhai korte hoy; tai test design technique (section 4).
3. **Early testing e taka bache.** Review e bhul requirement dhorle koyek minute; production e dhorle hotfix.
4. **Defect clustering.** Kichu module (checkout, payment) e beshirbhag bug thake. Okhane beshi test koro.
5. **Pesticide paradox.** Eki test bar bar chalale notun bug ar dhora pore na. Test update ar add koro.
6. **Testing context dependent.** Storefront ar banking app e alada depth lage.
7. **Absence-of-errors fallacy.** Bug-free software jodi bhul problem solve kore, taholeo kaje ashe na.

## SQA engineer protidin ki kore

- Code lekhar age requirement pore ar proshno kore
- Test scenario ar test case lekhe
- Notun feature manually test kore, edge case khuje
- Porishkar bug report kore ar fix retest kore
- Regression suite rakhe, stable ar bar bar hoy emon ongsho automate kore
- CI result dekhe, flaky test fix ba flag kore
- Release er jonno proman shoho "go / no-go" dey

## Verification vs validation

- **Verification:** "Product ta ki thik bhabe banacchi?" (spec er shathe mile; review, walkthrough)
- **Validation:** "Thik product ta ki banacchi?" (user er asol dorkar mete; UAT)
