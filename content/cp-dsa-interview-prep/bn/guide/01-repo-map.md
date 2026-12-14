---
title: "Repo টা কী, আর কোন জিনিস কোথায়"
summary: "\"সবে loop শিখলাম\" থেকে Google interview পর্যন্ত একটা repo: folder গুলো আর কোন problem কোথায় রাখা।"
---

[NizamChy/cp-dsa-interview-prep](https://github.com/NizamChy/cp-dsa-interview-prep) একটা single repo। যে beginner সবে loop শিখেছে, তাকে এটা Google software engineer interview এর জন্য ready করে। সব code C++17 এ, আর CI প্রতিটা push এ প্রতিটা `.cpp` compile করে।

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

## কোন problem কোথায় থাকে

| কী খুঁজছ | কোথায় আছে |
| --- | --- |
| **LeetCode** (interview style) problem | [`dsa/NN-topic/problems/`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa), যেমন `dsa/02-arrays-and-hashing/problems/0001-two-sum.cpp` |
| **Codeforces, AtCoder, beecrowd, Assiut sheet** solution | [`competitive-programming/`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/competitive-programming): `codeforces/problemset/`, `codeforces/contests/`, `atcoder/`, `beecrowd/`, `assiut-newcomers-sheet/`, `bootcamp-contests/` |
| **CSES** আর extra practice | `dsa/` এর প্রতিটা topic README র শেষে **Practice ladder** (LeetCode + Codeforces + CSES + AtCoder link) |
| সব কিছুর list | repo root এ [`PROBLEMS-INDEX.md`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/PROBLEMS-INDEX.md) |
| Ready-made contest code | [`cp-templates/`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/cp-templates) |

## File এর নাম কীভাবে দেওয়া

- **LeetCode:** problem number 4 digit এ pad করা + kebab case title: `0001-two-sum.cpp`, `0146-lru-cache.cpp`। LeetCode না হলে ছোট source tag: `cses-1671-shortest-routes-i.cpp`।
- **Codeforces:** `<contest><index>-<name>`, যেমন `0004A-watermelon.cpp`।
- **Assiut sheet:** `<letter>-<name>`, যেমন `a-say-hello-with-cpp.cpp`।

প্রতিটা `dsa/` solution একই header দিয়ে শুরু হয়, তাই তুমি **আগে শুধু Task line টা** পড়তে পারো:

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

## কোন দরজা দিয়ে ঢুকবে

| তুমি যদি… | যাও |
| --- | --- |
| একদম beginner | `00-start-here/` |
| Plan follow করতে ready | `roadmap/` |
| Coding round এর prep নিচ্ছ | `dsa/` |
| Contest করো | `cp-templates/` + `competitive-programming/` |
| Interview কাছে | `interview/` |

> **মনে রাখার লাইন:** `dsa/` = interview (LeetCode), `competitive-programming/` = judge আর contest solution, `cp-templates/` = ready code, আর topic README র practice ladder = extra rep (CSES সহ)।

Link: [README](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/README.md) · [CONTRIBUTING.md](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/CONTRIBUTING.md) (file naming এর নিয়ম)
