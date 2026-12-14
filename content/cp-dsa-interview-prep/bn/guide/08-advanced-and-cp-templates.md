---
title: "Advanced topic আর cp-templates"
summary: "Bits, math, strings, range queries আর design, সাথে 23 file এর contest library আর সেটা কীভাবে use করতে হয়।"
---

সপ্তাহ 12 এ আছে [18 Bit Manipulation](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/18-bit-manipulation), [19 Math](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/19-math-and-number-theory), [20 Strings](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/20-strings), [21 Range Queries](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/21-range-queries) আর [22 Design](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/22-design)।

| Topic | Signal | Tool |
| --- | --- | --- |
| Bits | "every element appears twice except one", "O(1) extra space", n ≤ 20 subset | XOR, `x & (x - 1)`, bitmask |
| Math | "answer modulo 10⁹+7", "count primes", n 10¹⁸ পর্যন্ত | modular arithmetic, sieve, fast power, gcd |
| Strings | "find pattern in text", "period", "longest palindrome" | KMP / Z, rolling hash, Manacher |
| Range queries | "`[l, r]` এর sum / min অনেকবার", "update সহ" | prefix sum, sparse table, Fenwick, segment tree |
| Design | "implement a class", "each call in O(1)", "LRU" | list + map (LRU), vector + index map (random O(1)) |

```cpp
bool pow2 = x > 0 && (x & (x - 1)) == 0;   // x & (x-1) clears the lowest set bit
int single = 0; for (int v : a) single ^= v; // v ^ v = 0, so pairs cancel out
```

### Range structure বাছাই

| দরকার | Use করো |
| --- | --- |
| array বদলায় না, range sum | prefix sum, O(1) query |
| array বদলায় না, range min/max | sparse table, O(1) query |
| point update + range sum | Fenwick (BIT), O(log n) |
| range update + range query | lazy segment tree, O(log n) |

### Design

LRU Cache (LC 146) classic example: doubly linked list use এর order রাখে, আর key থেকে list node এর hash map "খোঁজো আর সামনে আনো" কে O(1) করে। Topic 19–21 এ একটা করে combined, self-tested file ও আছে: `nt-toolkit.cpp`, `string-algorithms.cpp` আর `range-structures.cpp`।

## cp-templates: contest library

[`cp-templates/`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/cp-templates/README.md) এ 23 টা self-contained C++17 file। প্রতিটায় আছে একটা header (কী, usage, কখন, complexity, pitfall), copy করার code, আর একটা `main()` self-test (হাতে check করা case + brute force এর সাথে random test) যা `<file>: OK` print করে।

| Group | File |
| --- | --- |
| শুরু | `00-contest-template.cpp` (fast IO, multi-test loop, `dbg()` শুধু `-DLOCAL` এ) |
| Data structure | `dsu`, `fenwick`, `segment-tree-lazy`, `sparse-table`, `trie`, `ordered-set-pbds` |
| Graph | `dijkstra`, `bellman-ford`, `floyd-warshall`, `topological-sort`, `scc-tarjan`, `bridges-articulation`, `lca-binary-lifting`, `mst-kruskal`, `max-flow-dinic` |
| Math / string | `modint-and-combinatorics`, `sieve-and-factorization`, `matrix-exponentiation`, `kmp-z-function`, `string-hashing`, `geometry-basics`, `binary-search-templates` |

Contest এ কীভাবে use করবে:

1. `00-contest-template.cpp` থেকে শুরু করো।
2. শুধু দরকারি struct/function copy করো, self-test না।
3. বাসায় warning আর sanitizer দিয়ে compile করো:

```bash
g++ -std=c++17 -O2 -Wall -Wextra -DLOCAL -fsanitize=address,undefined a.cpp -o a
```

4. Submit এর আগে: sum 2·10⁹ পার হলে `long long`, আর test case এর মাঝে global state reset।

**Interview এ** compiler নেই, আর কেউ চায় না তুমি library মুখস্থ বলো। DSU, BFS/DFS, Dijkstra, topological sort, answer এর উপর binary search, trie আর Fenwick 10 মিনিটের কমে memory থেকে লিখতে পারতে হবে। Segment tree, KMP আর LCA মাঝে মাঝে আসে (আগে idea বলো, তারপর code)। `__gnu_pbds`, Pollard rho, Dinic আর convex hull শুধু contest এর tool।
