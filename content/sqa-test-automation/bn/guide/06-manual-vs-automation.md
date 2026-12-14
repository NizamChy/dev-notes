---
title: "Manual vs automation: কী automate করবে"
summary: "Automation tester কে replace করে না। Automation এর জন্য test case কীভাবে বাছবে, আর flaky suite কেন কিছু না থাকার চেয়েও খারাপ।"
---

## কার কী শক্তি

| Manual | Automation |
| --- | --- |
| নতুন feature, বদলাতে থাকা UI | stable, বার বার হয় এমন flow |
| exploratory, usability, look and feel | প্রতিটা build এ regression |
| একবারের check | অনেক data combination |
| মানুষের বিচার লাগে | speed আর consistency লাগে |
| শুরু করতে সস্তা | বানাতে আর maintain করতে সময় লাগে |

Automation শুধু **যা check করতে বলেছ তাই** check করে। আজকে button টা বেগুনি হয়ে গেছে, এটা মানুষই খেয়াল করে।

## আগে কী automate করবে

ভালো candidate:

- **Smoke test:** homepage load, login, search, add to cart
- **Critical business flow:** cart → checkout → place order; admin order create করে
- **প্রতিটা release এ** যে test চলে (regression)
- **অনেক data set** ওয়ালা test (আলাদা coupon, zone, quantity)
- হাতে করলে slow বা বিরক্তিকর এমন step (পরপর 5 টা order বানানো)

খারাপ candidate:

- যে feature প্রতি সপ্তাহে বদলায়
- একবারের test
- Visual বিচার ("দেখতে সুন্দর?")
- যেখানে আসল OTP, captcha বা আসল payment লাগে

## Automation এর লাভ

মোটা হিসাব: test automate করো যদি (manually চালাতে সময় × কত বার চলবে) পরিষ্কারভাবে (লিখতে সময় + maintain করতে সময়) এর চেয়ে বেশি হয়।

হাতে 5 মিনিট লাগে আর সপ্তাহে 3 বার চলে এমন checkout flow কয়েক সপ্তাহেই নিজের খরচ তুলে নেয়। যে test প্রতিটা sprint এ ভাঙে, তা কখনোই না।

## Flaky suite কেন বিপজ্জনক

- Test random ভাবে fail করলে মানুষ red build এ বিশ্বাস করে না
- তখন আসল failure ও ignore হয়
- Flaky test দ্রুত fix বা quarantine করো (section 10)

## Tool বাছাই

| Tool | Notes |
| --- | --- |
| **Playwright** | Chromium, Firefox, WebKit; auto-wait; trace viewer; default এ parallel; JS/TS, Python, Java, .NET |
| Selenium | classic, অনেক language, explicit wait লাগে, বড় ecosystem |
| Cypress | browser এর ভেতরে চলে, দারুণ DX, mainly Chromium-family + Firefox |
| Postman / Newman | API testing আর collection |
| k6 / JMeter | load আর performance |

এই topic এ **Playwright** use করা হয়েছে কারণ এটা একটা API দিয়ে তিনটা browser engine cover করে আর element এর জন্য নিজেই wait করে, যা timing এর বেশিরভাগ সমস্যা দূর করে।
