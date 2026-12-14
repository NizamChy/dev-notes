---
title: "SQA কী: QA vs QC vs testing"
summary: "Quality একটা process, শেষ মুহূর্তের check না। তিনটা শব্দ, testing এর 7 টা principle আর একজন SQA engineer আসলে কী করে।"
---

> SQA (Software Quality Assurance) হলো team এর সব কাজ যেটা দিয়ে bug **থামানো** হয়, **আগে ধরা** হয় আর **আবার না হয়**। Testing তার একটা অংশ মাত্র।

## তিনটা শব্দ যেগুলো মানুষ গুলিয়ে ফেলে

| | QA (Quality Assurance) | QC (Quality Control) | Testing |
| --- | --- | --- | --- |
| Focus | **process** | **product** | software চালানো |
| লক্ষ্য | defect থামানো | defect খোঁজা | নির্দিষ্ট build এ defect খোঁজা |
| কখন | পুরো lifecycle জুড়ে | কিছু বানানো হয়ে গেলে | test phase এ |
| Example | review checklist, coding standard, CI rule | code review, release inspect করা | checkout এর test case চালানো |

- QA জিজ্ঞেস করে: "আমাদের software বানানোর ধরন কি এমন যে bug কম হয়?"
- QC জিজ্ঞেস করে: "যা বানালাম তা কি requirement মেলে?"
- Testing হলো QC এর ভেতরের main কাজ: চালাও, actual vs expected মেলাও, report করো।

**Interview এ কেন দরকার:** যদি শুধু বলো "আমি click করে bug খুঁজি", তুমি tester এর মতো শোনাবে। যদি process নিয়েও বলো (review, test plan, CI gate, regression suite), তাহলে SQA engineer এর মতো শোনাবে।

## Error, defect, failure

- **Error (mistake):** মানুষ ভুল logic লেখে (যেমন `>=` এর জায়গায় `>`)।
- **Defect (bug, fault):** সেই ভুলটা code এ থেকে যায়।
- **Failure:** defect টা run হয় আর user ভুল behaviour দেখে (10 item এর cart এ discount পায় না)।

প্রতিটা defect failure ঘটায় না; কিছু code path কখনো চলেই না। তাই coverage important।

## Testing এর 7 টা principle (ISTQB)

1. **Testing defect এর উপস্থিতি দেখায়, অনুপস্থিতি না।** "কোনো bug পাইনি" মানে "bug নেই" না।
2. **Exhaustive testing অসম্ভব।** তোমাকে বাছাই করতে হয়; তাই test design technique (section 4)।
3. **Early testing এ টাকা বাঁচে।** Review এ ভুল requirement ধরলে কয়েক মিনিট; production এ ধরলে hotfix।
4. **Defect clustering।** কিছু module (checkout, payment) এ বেশিরভাগ bug থাকে। ওখানে বেশি test করো।
5. **Pesticide paradox।** একই test বার বার চালালে নতুন bug আর ধরা পড়ে না। Test update আর add করো।
6. **Testing context dependent।** Storefront আর banking app এ আলাদা depth লাগে।
7. **Absence-of-errors fallacy।** Bug-free software যদি ভুল problem solve করে, তাহলেও কাজে আসে না।

## SQA engineer প্রতিদিন কী করে

- Code লেখার আগে requirement পড়ে আর প্রশ্ন করে
- Test scenario আর test case লেখে
- নতুন feature manually test করে, edge case খোঁজে
- পরিষ্কার bug report করে আর fix retest করে
- Regression suite রাখে, stable আর বার বার হয় এমন অংশ automate করে
- CI result দেখে, flaky test fix বা flag করে
- Release এর জন্য প্রমাণ সহ "go / no-go" দেয়

## Verification vs validation

- **Verification:** "Product টা কি ঠিকভাবে বানাচ্ছি?" (spec এর সাথে মেলে; review, walkthrough)
- **Validation:** "ঠিক product টা কি বানাচ্ছি?" (user এর আসল দরকার মেটায়; UAT)
