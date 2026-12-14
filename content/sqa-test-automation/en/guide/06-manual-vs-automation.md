---
title: "Manual vs automation: what to automate"
summary: "Automation does not replace testers. How to choose test cases for automation, and why a flaky suite is worse than none."
---

## Strengths of each

| Manual | Automation |
| --- | --- |
| new features, changing UI | stable, repeated flows |
| exploratory, usability, look and feel | regression on every build |
| one-off checks | many data combinations |
| needs human judgement | needs speed and consistency |
| cheap to start | costs time to build and maintain |

Automation checks **what you told it to check**. A human notices that the button is purple today.

## What to automate first

Good candidates:

- **Smoke tests:** homepage loads, login, search, add to cart
- **Critical business flows:** cart → checkout → place order; admin creates an order
- Tests run **every release** (regression)
- Tests with **many data sets** (different coupons, zones, quantities)
- Steps that are slow or boring by hand (creating 5 orders in a row)

Bad candidates:

- Features still changing every week
- One-time tests
- Visual judgement ("does it look nice?")
- Things that need a real OTP, captcha or a real payment

## The return on automation

Rough rule: automate a test if (time to run manually × number of runs) is clearly bigger than (time to write + time to maintain).

A checkout flow that takes 5 minutes by hand and runs 3 times a week pays for itself in a few weeks. A test that breaks every sprint never does.

## Why a flaky suite is dangerous

- If tests fail randomly, people stop trusting red builds
- Then a real failure gets ignored
- Fix or quarantine flaky tests fast (section 10)

## Choosing a tool

| Tool | Notes |
| --- | --- |
| **Playwright** | Chromium, Firefox, WebKit; auto-wait; trace viewer; parallel by default; JS/TS, Python, Java, .NET |
| Selenium | the classic, many languages, needs explicit waits, bigger ecosystem |
| Cypress | runs in the browser, great DX, mainly Chromium-family + Firefox |
| Postman / Newman | API testing and collections |
| k6 / JMeter | load and performance |

This topic uses **Playwright** because it covers all three browser engines with one API and waits for elements automatically, which removes most timing problems.
