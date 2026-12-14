---
title: "Test level আর test type"
summary: "Unit, integration, system, acceptance; smoke vs sanity vs regression; functional vs non-functional; black box vs white box।"
---

## চারটা test level

| Level | কী test করে | সাধারণত কে | Storefront এ example |
| --- | --- | --- | --- |
| **Unit** | একটা function/component একা | developer | `calculateTotal(items)` ঠিক যোগফল দেয় |
| **Integration** | module গুলো একে অপরের সাথে কথা বলে | dev / SQA | cart service database এ save করে; checkout order API call করে |
| **System** | পুরো app end to end | SQA | browse → add to cart → checkout → order placed |
| **Acceptance (UAT)** | business এর দরকার মেটায় কি না | client / product owner | owner একটা আসলের মতো order দেয় আর approve করে |

**Test pyramid:** অনেক unit test (fast, সস্তা), তার চেয়ে কম integration/API test, অল্প কিছু end-to-end UI test (slow, বেশি ভঙ্গুর)। UI automation দামি, কিন্তু এটা pyramid এর চূড়া, পুরোটা না।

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
| প্রশ্ন | "Build টা কি test করার মতো stable?" | "এই একটা fix/feature কি কাজ করে?" | "Change এর কারণে আগের কোনো কাজ কি ভেঙে গেছে?" |
| Scope | চওড়া, অগভীর | সরু, গভীর | চওড়া, গভীর |
| কখন | প্রতিটা নতুন build | ছোট fix এর পর | release এর আগে, change এর পর |
| Example | homepage load, login, add to cart | coupon bug fix → শুধু coupon test | পুরো cart, checkout, order, admin suite |

**Regression এ automation সবচেয়ে কাজে আসে কেন:** regression মানে একই check বার বার। Machine ঠিক এটাই ভালো পারে।

## Functional vs non-functional

- **Functional:** system *কী* করে। Add to cart, place order, admin product বানায়।
- **Non-functional:** *কত ভালো* করে।
  - Performance (load, stress, spike)
  - Security (auth, injection, access control)
  - Usability, accessibility
  - Compatibility (Chrome, Firefox, Safari, mobile)
  - Reliability

## Black box, white box, grey box

- **Black box:** input আর output test করো, code জানা লাগে না। বেশিরভাগ manual আর UI testing।
- **White box:** code জানো, statement/branch coverage লক্ষ্য। Mostly unit test।
- **Grey box:** কিছু ভেতরের জ্ঞান (API, DB schema) black-box test কে guide করে। যে SQA network tab বা database ও দেখে, তার জন্য common।

## Interviewer দের আরও কিছু শব্দ

- **Exploratory testing:** একটা goal ধরে একই সাথে শেখা, design আর execute করা ("30 মিনিট coupon field ভাঙার চেষ্টা করো")।
- **Ad hoc testing:** plan ছাড়া, documentation ছাড়া।
- **Retesting vs regression:** retesting check করে *এই bug* fix হয়েছে কি না; regression check করে fix টা *আর কিছু* ভাঙেনি।
- **Positive vs negative testing:** valid input এ কাজ করবে; invalid input ভদ্রভাবে reject করবে।
