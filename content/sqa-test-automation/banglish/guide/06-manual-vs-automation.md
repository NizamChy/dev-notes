---
title: "Manual vs automation: ki automate korbe"
summary: "Automation tester ke replace kore na. Automation er jonno test case kivabe bachhbe, ar flaky suite keno kichu na thakar cheyeo kharap."
---

## Kar ki shokti

| Manual | Automation |
| --- | --- |
| notun feature, bodlate thaka UI | stable, bar bar hoy emon flow |
| exploratory, usability, look and feel | protita build e regression |
| ekbarer check | onek data combination |
| manusher bichar lage | speed ar consistency lage |
| shuru korte shosta | banate ar maintain korte shomoy lage |

Automation shudhu **ja check korte bolecho tai** check kore. Ajke button ta beguni hoye geche, eta manush-i kheyal kore.

## Age ki automate korbe

Bhalo candidate:

- **Smoke test:** homepage load, login, search, add to cart
- **Critical business flow:** cart → checkout → place order; admin order create kore
- **Protita release e** je test chole (regression)
- **Onek data set** wala test (alada coupon, zone, quantity)
- Hate korle slow ba birokto lage emon step (porpor 5 ta order banano)

Kharap candidate:

- Je feature protti shoptahe bodlay
- Ekbarer test
- Visual bichar ("dekhte shundor?")
- Jekhane asol OTP, captcha ba asol payment lage

## Automation er labh

Mota hishab: test automate koro jodi (manually chalate shomoy × koto bar chalbe) poriskar bhabe (likhte shomoy + maintain korte shomoy) er cheye beshi hoy.

Hate 5 minute lage ar shoptahe 3 bar chole emon checkout flow koyek shoptahei nijer khoroch tule ney. Je test protita sprint e bhange, ta kokhonoi na.

## Flaky suite keno bipodjonok

- Test random bhabe fail korle manush red build e bishwas kore na
- Tokhon asol failure o ignore hoy
- Flaky test druto fix ba quarantine koro (section 10)

## Tool bachai

| Tool | Notes |
| --- | --- |
| **Playwright** | Chromium, Firefox, WebKit; auto-wait; trace viewer; default e parallel; JS/TS, Python, Java, .NET |
| Selenium | classic, onek language, explicit wait lage, boro ecosystem |
| Cypress | browser er bhetore chole, darun DX, mainly Chromium-family + Firefox |
| Postman / Newman | API testing ar collection |
| k6 / JMeter | load ar performance |

Ei topic e **Playwright** use kora hoyeche karon eta ekta API diye tinta browser engine cover kore ar element er jonno nijei wait kore, ja timing er beshirbhag shomoshya dur kore.
