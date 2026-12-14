---
title: "What this repo is and where things live"
summary: "One repo from \"I just learned loops\" to a Google interview: the folders, and where each kind of problem is kept."
---

[NizamChy/cp-dsa-interview-prep](https://github.com/NizamChy/cp-dsa-interview-prep) is a single repo that takes you from a beginner who just learned loops to someone ready for a Google software engineer interview. All the code is C++17, and CI compiles every `.cpp` on every push.

```text
cp-dsa-interview-prep/
├── 00-start-here/            beginner guides + self-tested C++ basics (code/)
├── roadmap/                  16-week plan + progress tracker
├── dsa/                      22 interview patterns
│   └── NN-topic/
│       ├── README.md           intuition, template, pitfalls, Q&A, practice ladder
│       └── problems/*.cpp      solution + explanation + asserted tests
├── cp-templates/             contest library: DSU, segment tree, Dijkstra, LCA, modint, Dinic, ...
├── competitive-programming/  190 contest and sheet solutions
├── interview/                Google process, 45-min framework, behavioral, system design, CS Q&A
├── resources/                curated free resources
├── scripts/check.sh          compiles and tests everything (used by CI)
└── PROBLEMS-INDEX.md         one index of every problem in the repo
```

## Which problem lives where

| What you are looking for | Where it is |
| --- | --- |
| **LeetCode** (interview-style) problems | [`dsa/NN-topic/problems/`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa), e.g. `dsa/02-arrays-and-hashing/problems/0001-two-sum.cpp` |
| **Codeforces, AtCoder, beecrowd, Assiut sheet** solutions | [`competitive-programming/`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/competitive-programming): `codeforces/problemset/`, `codeforces/contests/`, `atcoder/`, `beecrowd/`, `assiut-newcomers-sheet/`, `bootcamp-contests/` |
| **CSES** and extra practice | the **Practice ladder** at the end of each topic README in `dsa/` (LeetCode + Codeforces + CSES + AtCoder links) |
| A list of everything | [`PROBLEMS-INDEX.md`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/PROBLEMS-INDEX.md) at the repo root |
| Reusable contest code | [`cp-templates/`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/cp-templates) |

## How files are named

- **LeetCode:** the problem number padded to 4 digits plus the title in kebab case: `0001-two-sum.cpp`, `0146-lru-cache.cpp`. Non-LeetCode problems get a short source tag, e.g. `cses-1671-shortest-routes-i.cpp`.
- **Codeforces:** `<contest><index>-<name>`, e.g. `0004A-watermelon.cpp`.
- **Assiut sheet:** `<letter>-<name>`, e.g. `a-say-hello-with-cpp.cpp`.

Every `dsa/` solution starts with the same header, so you can read **just the Task line first**:

```cpp
/*
 * Problem : Two Sum (LeetCode 1)
 * Link    : https://leetcode.com/problems/two-sum/
 * Pattern : Arrays & Hashing
 * Level   : Easy
 *
 * Task    : One or two lines in my own words.
 * Idea    : The key insight. Mention the brute force and why it is too slow.
 * Time    : O(n)      Space : O(n)
 * Pitfalls: Edge cases interviewers poke at.
 */
```

## Which door to use

| If you are… | Go to |
| --- | --- |
| A complete beginner | `00-start-here/` |
| Ready to follow a plan | `roadmap/` |
| Preparing for coding rounds | `dsa/` |
| Doing contests | `cp-templates/` + `competitive-programming/` |
| Close to interviews | `interview/` |

> **Key line:** `dsa/` = interview (LeetCode), `competitive-programming/` = judge and contest solutions, `cp-templates/` = ready-made code, and the topic README practice ladders = extra reps (CSES and more).

Links: [README](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/README.md) · [CONTRIBUTING.md](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/CONTRIBUTING.md) (file naming rules)
