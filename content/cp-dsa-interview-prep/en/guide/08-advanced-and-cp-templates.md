---
title: "Advanced topics and cp-templates"
summary: "Bits, math, strings, range queries and design, plus the 23-file contest library and how to use it."
---

Week 12 covers [18 Bit Manipulation](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/18-bit-manipulation), [19 Math](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/19-math-and-number-theory), [20 Strings](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/20-strings), [21 Range Queries](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/21-range-queries) and [22 Design](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/22-design).

| Topic | Signal | Tool |
| --- | --- | --- |
| Bits | "every element appears twice except one", "O(1) extra space", n ≤ 20 subsets | XOR, `x & (x - 1)`, bitmask |
| Math | "answer modulo 10⁹+7", "count primes", n up to 10¹⁸ | modular arithmetic, sieve, fast power, gcd |
| Strings | "find pattern in text", "period", "longest palindrome" | KMP / Z, rolling hash, Manacher |
| Range queries | "sum / min of `[l, r]` many times", "with updates" | prefix sums, sparse table, Fenwick, segment tree |
| Design | "implement a class", "each call in O(1)", "LRU" | list + map (LRU), vector + index map (random O(1)) |

```cpp
bool pow2 = x > 0 && (x & (x - 1)) == 0;   // x & (x-1) clears the lowest set bit
int single = 0; for (int v : a) single ^= v; // v ^ v = 0, so pairs cancel out
```

### Choosing a range structure

| Need | Use |
| --- | --- |
| array never changes, range sum | prefix sums, O(1) query |
| array never changes, range min/max | sparse table, O(1) query |
| point updates + range sum | Fenwick (BIT), O(log n) |
| range updates + range queries | lazy segment tree, O(log n) |

### Design

LRU Cache (LC 146) is the classic: a doubly linked list keeps the order of use, a hash map from key to list node makes "find and move to front" O(1). Topics 19–21 also have one combined, self-tested file each: `nt-toolkit.cpp`, `string-algorithms.cpp` and `range-structures.cpp`.

## cp-templates: the contest library

[`cp-templates/`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/cp-templates/README.md) has 23 self-contained C++17 files. Each one has a header (what, usage, when, complexity, pitfalls), the code to copy, and a `main()` self-test (hand-checked cases + random tests against a brute force) that prints `<file>: OK`.

| Group | Files |
| --- | --- |
| Start | `00-contest-template.cpp` (fast IO, multi-test loop, `dbg()` only with `-DLOCAL`) |
| Data structures | `dsu`, `fenwick`, `segment-tree-lazy`, `sparse-table`, `trie`, `ordered-set-pbds` |
| Graphs | `dijkstra`, `bellman-ford`, `floyd-warshall`, `topological-sort`, `scc-tarjan`, `bridges-articulation`, `lca-binary-lifting`, `mst-kruskal`, `max-flow-dinic` |
| Math / strings | `modint-and-combinatorics`, `sieve-and-factorization`, `matrix-exponentiation`, `kmp-z-function`, `string-hashing`, `geometry-basics`, `binary-search-templates` |

How to use them in a contest:

1. Start from `00-contest-template.cpp`.
2. Copy only the struct/function you need, not the self-test.
3. Compile at home with warnings and sanitizers:

```bash
g++ -std=c++17 -O2 -Wall -Wextra -DLOCAL -fsanitize=address,undefined a.cpp -o a
```

4. Before submitting: `long long` where sums pass 2·10⁹, and reset global state between test cases.

**In an interview** there is no compiler and nobody wants you to recite a library. DSU, BFS/DFS, Dijkstra, topological sort, binary search on the answer, tries and Fenwick should be writable from memory in under 10 minutes. Segment trees, KMP and LCA come up occasionally (explain first, then code). `__gnu_pbds`, Pollard rho, Dinic and convex hull are contest-only tools.
