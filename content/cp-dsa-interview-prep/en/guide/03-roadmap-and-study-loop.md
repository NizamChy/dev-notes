---
title: "The 16-week roadmap and the study loop"
summary: "Five phases, two parallel tracks, and the timer → idea → re-solve on day +3 and +7 loop that makes it stick."
---

The [roadmap](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/roadmap/README.md) runs two tracks at the same time:

- **Interview track** (`dsa/`): pattern-by-pattern LeetCode-style problems. This is what Google coding rounds test.
- **Contest track** (`competitive-programming/`, `cp-templates/`): Codeforces / AtCoder for speed and accuracy under pressure.

Budget: about 3 hours on weekdays and 6 on weekends (≈ 27 h/week). With less time, stretch the phases, but don't skip any.

| Phase | Weeks | Goal | Exit criteria |
| --- | --- | --- | --- |
| 0. Foundations | 1–2 | C++ & STL, Big-O | write any `dsa/01` STL snippet from memory |
| 1. Core patterns | 3–8 | topics 02–12 | a random Medium in ≤ 30 min |
| 2. Advanced patterns | 9–12 | topics 13–22 | Medium ≤ 25 min, Hard ≤ 45 min |
| 3. Interview mode | 13–16 | mocks, behavioral, system design | 8+ mocks with "hire" self-scores, story bank done |
| 4. Apply & maintain | 17+ | applications, referrals, 1 contest/week | recruiter screens booked |

A complete beginner first spends 2–4 weeks on `00-start-here` and comes back after solving ~50 of the first 100 problems. The phase 2 contest target is Codeforces **1400+** (Specialist).

## The study loop for one topic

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

**Why +3 and +7?** Reading a solution makes you feel you understood it. Writing it again from memory three days later shows whether you actually did. The second re-solve after seven days moves it into long-term memory (spaced repetition).

## Daily routine (weekday, ~3 h)

1. **10 min**: re-solve yesterday's missed problem from memory.
2. **2 h**: 2–3 new problems from the current topic, timed.
3. **30 min**: write the "Idea" line for each one in your own words; read one Interview Q&A.
4. **20 min**: one spaced-repetition re-solve (from 3 or 7 days ago).

## Contest track rules

- 1 Codeforces round per week (Div. 2/3), then **upsolve** the first problem you couldn't finish.
- Practise about 100–300 points above your rating. Easy problems build speed but rarely teach anything new.
- A virtual contest once a week, timed, no editorial.

The rating ladder (800 → 1200 → 1600 → 1900) with topics per band is in [competitive-programming/README.md](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/competitive-programming/README.md). Tick topics in [progress-tracker.md](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/roadmap/progress-tracker.md) only when you can solve **every** problem in it without looking, in interview time.
