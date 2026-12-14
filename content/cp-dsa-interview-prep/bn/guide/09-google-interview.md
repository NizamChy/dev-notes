---
title: "Google interview"
summary: "Hiring pipeline, 45 মিনিটের coding script, STAR story দিয়ে Googleyness, আর system design এর basics।"
---

সব কিছু আছে [`interview/`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/README.md) এ। Repo নিজেই বলে process এর details সময়ের সাথে বদলায় আর দেশ, role, level ভেদে আলাদা, তাই এটা "typically" হিসেবে নাও আর recruiter এর কাছে confirm করো।

## Pipeline

```text
application / referral → recruiter screen (15–30 min) → online assessment (some roles)
→ phone/video screen (45 min coding) → onsite loop (4–5 × 45 min)
→ hiring committee (you are not there) → team matching → offer
```

Level: **L3** = new grad (strong coding, system design সাধারণত লাগে না), **L4** = ~2–5 বছর (প্রায়ই একটা design round), **L5** = senior (design খুব জরুরি)। চারটা জিনিস score হয়: **General Cognitive Ability**, **Role-Related Knowledge**, **Leadership** আর **Googleyness**।

## 45 মিনিটের coding script

| মিনিট | Phase | Output |
| --- | --- | --- |
| 0–3 | Intro | — |
| 3–8 | **Clarify** | নিজের ভাষায় বলো, input, size, edge case জিজ্ঞেস করো; assumption লিখে রাখো |
| 8–10 | **Examples** | একটা normal + একটা edge case, হাতে solve |
| 10–13 | **Brute force** | এক লাইন + Big-O (code করবে না) |
| 13–20 | **Optimize** | approach + complexity, **interviewer এর সাথে agree করে** |
| 20–35 | **Code** | clean code, non-obvious অংশ বলে বলে |
| 35–40 | **Test** | dry-run, edge case, ঠান্ডা মাথায় bug fix |
| 40–45 | Follow-up / তোমার প্রশ্ন | — |

Optimize করার সময় নিজেকে জিজ্ঞেস করো: কোন কাজ repeat হচ্ছে? (precompute / hash map) কোনো order আছে? (sort, two pointers, binary search) বারবার best টা লাগবে? (heap) Connection নিয়ে? (graph) Overlapping subproblem সহ choice? (DP) Answer অনুমান করে check করা যায়? (answer এর উপর binary search) n ≤ 20? (bitmask / backtracking)

> চুপচাপ করা সঠিক solution, বলে বলে করা solution এর চেয়ে **কম** score পায়। Interviewer শুধু তা-ই লিখতে পারে যা তুমি বলো আর করো।

তুমি লিখবে plain doc এ, autocomplete আর compiler ছাড়া। তাই সপ্তাহ 13 থেকে roadmap ঠিক ওভাবে, জোরে জোরে বলে practice করতে বলে।

## Googleyness & Leadership

পুরো 45 মিনিটের একটা round, অন্যগুলোর মতোই score হয়। এটা খোঁজে: ambiguity তে স্বাচ্ছন্দ্য, bias to action, collaboration, ownership, user কে আগে রাখা, humility আর সঠিক কাজ করা। New grad এর জন্য leadership মানে **influence আর initiative**, মানুষ manage করা না।

**STAR** দিয়ে উত্তর দাও:

| অংশ | ভাগ | কী থাকবে |
| --- | --- | --- |
| Situation | ~10% | 1–2 লাইন context |
| Task | ~10% | *তোমার* দায়িত্ব |
| Action | ~60% | **তুমি** কী করেছ আর কেন। "We" না, "I" বলো |
| Result | ~20% | সংখ্যা, কী শিখেছ, কী বদলাতে |

**8 টা সত্যি গল্পের bank** বানাও যা সব ধরনের প্রশ্ন cover করে (প্রতিটা 2–3 মিনিট)। ICPC team contest, internship, open source আর TA কাজ ভালো source।

## System design basics

L4+ এর জন্য জরুরি, L3 এর follow-up এও কাজে লাগে। Fundamentals: load balancing, caching, CDN, SQL বনাম NoSQL, replication, sharding, CAP, message queue, rate limiting, consistent hashing, back-of-the-envelope হিসাব।

| মিনিট | Step |
| --- | --- |
| 0–5 | requirement (functional + non-functional) |
| 5–10 | estimate: user, QPS, storage |
| 10–15 | API |
| 15–20 | data model, SQL বনাম NoSQL |
| 20–30 | high-level design (box আর main request flow) |
| 30–40 | সবচেয়ে কঠিন অংশ নিয়ে deep dive |
| 40–45 | bottleneck আর trade-off |

প্রতিবার choice করার সময় trade-off টা বলো। ছয়টা worked outline: URL shortener, rate limiter, news feed, chat, web crawler, typeahead।

Folder এ আরও আছে: [CS fundamentals Q&A](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/05-cs-fundamentals-qa.md), [resume](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/06-resume-and-application.md), [mock interview plan](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/07-mock-interview-plan.md) (সপ্তাহে 2 টা mock, 1–4 rubric) আর [final-week checklist](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/08-final-week-checklist.md)।
