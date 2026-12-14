---
title: "16 সপ্তাহের roadmap আর study loop"
summary: "পাঁচটা phase, দুটো parallel track, আর timer → idea → day +3 ও +7 এ re-solve loop যা জিনিসটা মাথায় বসায়।"
---

[Roadmap](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/roadmap/README.md) এ দুটো track একসাথে চলে:

- **Interview track** (`dsa/`): pattern ধরে ধরে LeetCode style problem। Google coding round এ এটাই test হয়।
- **Contest track** (`competitive-programming/`, `cp-templates/`): Codeforces / AtCoder, চাপের মধ্যে speed আর accuracy এর জন্য।

Budget: weekday তে প্রায় 3 ঘণ্টা, weekend এ 6 (≈ 27 ঘণ্টা/সপ্তাহ)। সময় কম হলে phase লম্বা করো, কিন্তু কোনো phase skip করবে না।

| Phase | সপ্তাহ | লক্ষ্য | বের হওয়ার শর্ত |
| --- | --- | --- | --- |
| 0. Foundations | 1–2 | C++ & STL, Big-O | `dsa/01` এর যেকোনো STL snippet memory থেকে লেখা |
| 1. Core patterns | 3–8 | topic 02–12 | random একটা Medium ≤ 30 মিনিটে |
| 2. Advanced patterns | 9–12 | topic 13–22 | Medium ≤ 25 মিনিট, Hard ≤ 45 মিনিট |
| 3. Interview mode | 13–16 | mock, behavioral, system design | 8+ mock "hire" self-score সহ, story bank ready |
| 4. Apply & maintain | 17+ | application, referral, সপ্তাহে 1 contest | recruiter screen book হয়েছে |

একদম beginner হলে আগে 2–4 সপ্তাহ `00-start-here` এ কাটাও, first 100 এর ~50 টা solve করে ফিরে এসো। Phase 2 এর contest target হলো Codeforces **1400+** (Specialist)।

## একটা topic এর study loop

```text
read README  →  type the template yourself
      │
      ▼
for each problem: read only the Task line → 25-min timer
      │  stuck? read only the Idea line → 10 more minutes
      │  still stuck? read the solution, close it, rewrite from memory
      ▼
answer the README's Interview Q&A out loud
      │
      ▼
log the miss in progress-tracker.md → re-solve on day +3 and day +7
```

**+3 আর +7 কেন?** Solution পড়লে মনে হয় বুঝে গেছি। তিন দিন পর memory থেকে আবার লিখতে পারলে বোঝা যায় আসলে বুঝেছ কিনা। সাত দিন পর দ্বিতীয়বার re-solve করলে সেটা long-term memory তে চলে যায় (spaced repetition)।

## Daily routine (weekday, ~3 ঘণ্টা)

1. **10 মিনিট**: গতকালের miss করা problem memory থেকে আবার solve।
2. **2 ঘণ্টা**: current topic এর 2–3 টা নতুন problem, timer দিয়ে।
3. **30 মিনিট**: প্রতিটার "Idea" line নিজের ভাষায় লেখো; একটা Interview Q&A পড়ো।
4. **20 মিনিট**: একটা spaced-repetition re-solve (3 বা 7 দিন আগের)।

## Contest track এর নিয়ম

- সপ্তাহে 1 টা Codeforces round (Div. 2/3), তারপর যে প্রথম problem শেষ করতে পারোনি সেটা **upsolve** করো।
- নিজের rating এর 100–300 point উপরে practice করো। সহজ problem speed বানায়, কিন্তু নতুন কিছু খুব কম শেখায়।
- সপ্তাহে একটা virtual contest, timer দিয়ে, editorial ছাড়া।

Rating ladder (800 → 1200 → 1600 → 1900), প্রতিটা band এর topic সহ, আছে [competitive-programming/README.md](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/competitive-programming/README.md) এ। [progress-tracker.md](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/roadmap/progress-tracker.md) এ topic tick দেবে শুধু তখন, যখন এর **সব** problem না দেখে interview time এ solve করতে পারো।
