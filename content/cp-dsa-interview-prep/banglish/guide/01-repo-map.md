---
title: "Repo ta ki, ar kon jinish kothay"
summary: "\"Ekhon loop shikhlam\" theke Google interview porjonto ekta repo: folder gula ar kon problem kothay rakha."
---

[NizamChy/cp-dsa-interview-prep](https://github.com/NizamChy/cp-dsa-interview-prep) ekta single repo. Je beginner matro loop shikheche, take eta Google software engineer interview er jonno ready kore. Shob code C++17 e, ar CI prottek push e protita `.cpp` compile kore.

```text
cp-dsa-interview-prep/
├── 00-start-here/            beginner guide + self-tested C++ basics (code/)
├── roadmap/                  16 shoptaher plan + progress tracker
├── dsa/                      22 ta interview pattern
│   └── NN-topic/
│       ├── README.md           intuition, template, pitfall, Q&A, practice ladder
│       └── problems/*.cpp      solution + explanation + assert diye test
├── cp-templates/             contest library: DSU, segment tree, Dijkstra, LCA, modint, Dinic, ...
├── competitive-programming/  190 ta contest ar sheet solution
├── interview/                Google process, 45 min framework, behavioral, system design, CS Q&A
├── resources/                bachai kora free resource
├── scripts/check.sh          shob compile ar test kore (CI eta use kore)
└── PROBLEMS-INDEX.md         repo r shob problem er ekta index
```

## Kon problem kothay thake

| Ki khujcho | Kothay ache |
| --- | --- |
| **LeetCode** (interview style) problem | [`dsa/NN-topic/problems/`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa), jemon `dsa/02-arrays-and-hashing/problems/0001-two-sum.cpp` |
| **Codeforces, AtCoder, beecrowd, Assiut sheet** solution | [`competitive-programming/`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/competitive-programming): `codeforces/problemset/`, `codeforces/contests/`, `atcoder/`, `beecrowd/`, `assiut-newcomers-sheet/`, `bootcamp-contests/` |
| **CSES** ar extra practice | `dsa/` er protita topic README r sheshe **Practice ladder** (LeetCode + Codeforces + CSES + AtCoder link) |
| Shob kichur list | repo root e [`PROBLEMS-INDEX.md`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/PROBLEMS-INDEX.md) |
| Ready-made contest code | [`cp-templates/`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/cp-templates) |

## File er naam kivabe dewa

- **LeetCode:** problem number 4 digit e pad kora + kebab case title: `0001-two-sum.cpp`, `0146-lru-cache.cpp`. LeetCode na hole chhoto source tag: `cses-1671-shortest-routes-i.cpp`.
- **Codeforces:** `<contest><index>-<name>`, jemon `0004A-watermelon.cpp`.
- **Assiut sheet:** `<letter>-<name>`, jemon `a-say-hello-with-cpp.cpp`.

Protita `dsa/` solution eki header diye shuru hoy, tai tumi **age shudhu Task line ta** porte paro:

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

## Kon dorja diye dhukbe

| Tumi jodi… | Jao |
| --- | --- |
| Ekdom beginner | `00-start-here/` |
| Plan follow korte ready | `roadmap/` |
| Coding round er prep nichho | `dsa/` |
| Contest koro | `cp-templates/` + `competitive-programming/` |
| Interview kache | `interview/` |

> **Mone rakhar line:** `dsa/` = interview (LeetCode), `competitive-programming/` = judge ar contest solution, `cp-templates/` = ready code, ar topic README r practice ladder = extra rep (CSES shoho).

Link: [README](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/README.md) · [CONTRIBUTING.md](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/CONTRIBUTING.md) (file naming er niyom)
