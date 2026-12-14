---
title: "The Google interview"
summary: "The hiring pipeline, the 45-minute coding script, Googleyness with STAR stories, and system design basics."
---

Everything here is in [`interview/`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/README.md). The repo itself says process details change and differ by country, role and level, so treat it as "typically" and confirm with your recruiter.

## The pipeline

```text
application / referral → recruiter screen (15–30 min) → online assessment (some roles)
→ phone/video screen (45 min coding) → onsite loop (4–5 × 45 min)
→ hiring committee (you are not there) → team matching → offer
```

Levels: **L3** = new grad (strong coding, system design usually not asked), **L4** = ~2–5 years (often one design round), **L5** = senior (design is critical). Four attributes are scored: **General Cognitive Ability**, **Role-Related Knowledge**, **Leadership** and **Googleyness**.

## The 45-minute coding script

| Minutes | Phase | Output |
| --- | --- | --- |
| 0–3 | Intro | — |
| 3–8 | **Clarify** | restate, ask about input, size, edge cases; write the assumptions down |
| 8–10 | **Examples** | one normal + one edge case, solved by hand |
| 10–13 | **Brute force** | one sentence + Big-O (don't code it) |
| 13–20 | **Optimize** | approach + complexity, **agreed with the interviewer** |
| 20–35 | **Code** | clean code, narrate the non-obvious parts |
| 35–40 | **Test** | dry-run, edge cases, fix bugs calmly |
| 40–45 | Follow-ups / your questions | — |

Questions to ask yourself while optimizing: What work is repeated? (precompute / hash map) Is there an order? (sort, two pointers, binary search) Do I need the best one repeatedly? (heap) Is it about connections? (graph) Choices with overlapping subproblems? (DP) Can I guess the answer and check it? (binary search on the answer) Is n ≤ 20? (bitmask / backtracking)

> A silent correct solution scores **lower** than a narrated one. The interviewer can only write down what you say and do.

You write in a plain doc with no autocomplete and no compiler, so from week 13 the roadmap has you practise exactly like that, out loud.

## Googleyness & Leadership

A full 45-minute round, scored like the others. It looks for comfort with ambiguity, bias to action, collaboration, ownership, putting users first, humility and doing the right thing. For a new grad, leadership means **influence and initiative**, not managing people.

Answer with **STAR**:

| Part | Share | Content |
| --- | --- | --- |
| Situation | ~10% | 1–2 sentences of context |
| Task | ~10% | *your* responsibility |
| Action | ~60% | what **you** did and why. Say "I", not "we" |
| Result | ~20% | numbers, what you learned, what you'd change |

Build a **bank of 8 real stories** that cover all the question areas (2–3 minutes each). ICPC team contests, internships, open source and TA work are good sources.

## System design basics

Essential for L4+, still useful for L3 follow-ups. The fundamentals: load balancing, caching, CDN, SQL vs NoSQL, replication, sharding, CAP, message queues, rate limiting, consistent hashing, back-of-the-envelope numbers.

| Minutes | Step |
| --- | --- |
| 0–5 | requirements (functional + non-functional) |
| 5–10 | estimates: users, QPS, storage |
| 10–15 | API |
| 15–20 | data model, SQL vs NoSQL |
| 20–30 | high-level design (boxes and the main request flow) |
| 30–40 | deep dive into the hardest part |
| 40–45 | bottlenecks and trade-offs |

Name the trade-off every time you choose. Six worked outlines: URL shortener, rate limiter, news feed, chat, web crawler, typeahead.

Also in the folder: [CS fundamentals Q&A](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/05-cs-fundamentals-qa.md), [resume](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/06-resume-and-application.md), [mock interview plan](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/07-mock-interview-plan.md) (2 mocks a week, a 1–4 rubric) and a [final-week checklist](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/08-final-week-checklist.md).
