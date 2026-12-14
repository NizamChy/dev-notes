---
title: "Complexity and the C++ STL"
summary: "Read the constraints and pick the complexity, amortized cost in one table, and the STL as a toolbox."
---

Topic [`dsa/01-complexity-and-cpp-stl`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/01-complexity-and-cpp-stl) covers two skills that come before any pattern: **estimating the complexity you need from the constraints**, and **writing it fluently in C++**. Every snippet is asserted in [`stl-cheatsheet.cpp`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/dsa/01-complexity-and-cpp-stl/problems/stl-cheatsheet.cpp).

## Big-O is about growth, not seconds

Finding a name in a 1 000-page phone book:

- Page by page: **O(n)**. Twice the pages, twice the work.
- Open the middle, halve again: **O(log n)**. 1 000 pages ≈ 10 steps, 1 000 000 pages ≈ 20.
- Compare every page with every other page: **O(n²)**. Twice the pages, four times the work.

Rules: drop constants (`3n² + 10n log n` → `O(n²)`), nested loops multiply, sequential blocks add, several inputs keep their own variables (BFS = `O(V + E)`, grid = `O(R·C)`).

## Pick the algorithm from the constraints

A judge does roughly **10⁸ simple operations per second**.

| Largest n | Target | Typical technique |
| --- | --- | --- |
| ≤ 10 | O(n!) | permutations, backtracking |
| ≤ 20 | O(2ⁿ·n) | subsets, bitmask DP |
| ≤ 500 | O(n³) | Floyd–Warshall, interval DP |
| ≤ 5 000 | O(n²) | 2-D DP, all pairs |
| ≤ 10⁶ | O(n log n) / O(n) | sorting, heaps, two pointers, hashing |
| ≤ 10⁹ / 10¹⁸ | O(log n) / O(1) | binary search, math, fast power |

If an interviewer gives no constraints, **ask**. If they say "as large as you like", aim for O(n) or O(n log n).

## Amortized O(1)

A `vector` doubles its capacity when full. Over 8 `push_back` calls only 7 copies happen in total, fewer than one per push. A single push can cost O(n) (push 5 copied 4 items), but the **average over the sequence** is constant. The same argument explains why a monotonic stack's inner `while` loop is O(n) **in total**: each element is pushed once and popped at most once.

## The STL as a toolbox

| Container | Picture | Use for |
| --- | --- | --- |
| `vector` | numbered lockers | arrays, adjacency lists |
| `map` / `set` | dictionary in sorted order | ordered keys, `lower_bound`, O(log n) |
| `unordered_map` / `unordered_set` | coat check | "seen before?", counts, O(1) average |
| `priority_queue` | hospital triage | always take the most urgent next |
| `stack` / `queue` / `deque` | plates / a shop line | DFS, BFS, monotonic deque |

```cpp
priority_queue<int, vector<int>, greater<int>> minHeap;  // default is a max-heap
auto it = lower_bound(a.begin(), a.end(), x);          // first element >= x, on a sorted range
if (cnt.count(key)) { ... }                            // cnt[key] inside an if would INSERT key
```

Pitfalls the repo keeps pointing at: `int` overflow (use `long long` once sums pass ~2·10⁹), `map[key]` creating keys by accident, and `unordered_map` being O(n) in the worst case when keys collide.
