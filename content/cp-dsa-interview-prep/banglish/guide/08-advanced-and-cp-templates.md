---
title: "Advanced topic ar cp-templates"
summary: "Bits, math, strings, range queries ar design, plus 23 file er contest library ar sheta kivabe use korte hoy."
---

Shoptah 12 e ache [18 Bit Manipulation](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/18-bit-manipulation), [19 Math](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/19-math-and-number-theory), [20 Strings](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/20-strings), [21 Range Queries](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/21-range-queries) ar [22 Design](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/22-design).

| Topic | Signal | Tool |
| --- | --- | --- |
| Bits | "every element appears twice except one", "O(1) extra space", n ≤ 20 subset | XOR, `x & (x - 1)`, bitmask |
| Math | "answer modulo 10⁹+7", "count primes", n 10¹⁸ porjonto | modular arithmetic, sieve, fast power, gcd |
| Strings | "find pattern in text", "period", "longest palindrome" | KMP / Z, rolling hash, Manacher |
| Range queries | "`[l, r]` er sum / min onekbar", "update shoho" | prefix sum, sparse table, Fenwick, segment tree |
| Design | "implement a class", "each call in O(1)", "LRU" | list + map (LRU), vector + index map (random O(1)) |

```cpp
bool pow2 = x > 0 && (x & (x - 1)) == 0;   // x & (x-1) clears the lowest set bit
int single = 0; for (int v : a) single ^= v; // v ^ v = 0, so pairs cancel out
```

### Range structure bachai

| Dorkar | Use koro |
| --- | --- |
| array bodlay na, range sum | prefix sum, O(1) query |
| array bodlay na, range min/max | sparse table, O(1) query |
| point update + range sum | Fenwick (BIT), O(log n) |
| range update + range query | lazy segment tree, O(log n) |

### Design

LRU Cache (LC 146) classic example: doubly linked list use er order rakhe, ar key theke list node er hash map "khujo ar shamne ano" ke O(1) kore. Topic 19–21 e ekta kore combined, self-tested file o ache: `nt-toolkit.cpp`, `string-algorithms.cpp` ar `range-structures.cpp`.

## cp-templates: contest library

[`cp-templates/`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/cp-templates/README.md) e 23 ta self-contained C++17 file. Protitay ache ekta header (ki, usage, kokhon, complexity, pitfall), copy korar code, ar ekta `main()` self-test (hate check kora case + brute force er shathe random test) ja `<file>: OK` print kore.

| Group | File |
| --- | --- |
| Shuru | `00-contest-template.cpp` (fast IO, multi-test loop, `dbg()` shudhu `-DLOCAL` e) |
| Data structure | `dsu`, `fenwick`, `segment-tree-lazy`, `sparse-table`, `trie`, `ordered-set-pbds` |
| Graph | `dijkstra`, `bellman-ford`, `floyd-warshall`, `topological-sort`, `scc-tarjan`, `bridges-articulation`, `lca-binary-lifting`, `mst-kruskal`, `max-flow-dinic` |
| Math / string | `modint-and-combinatorics`, `sieve-and-factorization`, `matrix-exponentiation`, `kmp-z-function`, `string-hashing`, `geometry-basics`, `binary-search-templates` |

Contest e kivabe use korbe:

1. `00-contest-template.cpp` theke shuru koro.
2. Shudhu dorkari struct/function copy koro, self-test na.
3. Bashay warning ar sanitizer diye compile koro:

```bash
g++ -std=c++17 -O2 -Wall -Wextra -DLOCAL -fsanitize=address,undefined a.cpp -o a
```

4. Submit er age: sum 2·10⁹ par hole `long long`, ar test case er majhe global state reset.

**Interview e** compiler nai, ar keu chay na tumi library mukhosto bolo. DSU, BFS/DFS, Dijkstra, topological sort, answer er upor binary search, trie ar Fenwick 10 minute er kom e memory theke likhte parte hobe. Segment tree, KMP ar LCA majhe majhe ashe (age idea bolo, tarpor code). `__gnu_pbds`, Pollard rho, Dinic ar convex hull shudhu contest er tool.
