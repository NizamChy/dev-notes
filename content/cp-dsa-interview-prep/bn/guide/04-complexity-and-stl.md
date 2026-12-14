---
title: "Complexity আর C++ STL"
summary: "Constraint পড়ে complexity বাছাই, এক table এ amortized cost, আর toolbox হিসেবে STL।"
---

Topic [`dsa/01-complexity-and-cpp-stl`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/01-complexity-and-cpp-stl) দুটো skill শেখায় যা যেকোনো pattern এর আগে লাগে: **constraint থেকে দরকারি complexity অনুমান করা**, আর **C++ এ সেটা সহজে লেখা**। প্রতিটা snippet [`stl-cheatsheet.cpp`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/dsa/01-complexity-and-cpp-stl/problems/stl-cheatsheet.cpp) এ assert করা আছে।

## Big-O মানে growth, সেকেন্ড না

1 000 page এর phone book এ একটা নাম খোঁজা:

- Page by page: **O(n)**। Page দ্বিগুণ, কাজ দ্বিগুণ।
- মাঝখানে খোলো, আবার অর্ধেক করো: **O(log n)**। 1 000 page ≈ 10 step, 1 000 000 page ≈ 20।
- প্রতিটা page কে বাকি সব page এর সাথে মেলানো: **O(n²)**। Page দ্বিগুণ, কাজ চারগুণ।

নিয়ম: constant বাদ দাও (`3n² + 10n log n` → `O(n²)`), nested loop গুণ হয়, পরপর block যোগ হয়, একাধিক input নিজের variable রাখে (BFS = `O(V + E)`, grid = `O(R·C)`)।

## Constraint দেখে algorithm বাছাই

Judge সেকেন্ডে প্রায় **10⁸ টা simple operation** করে।

| সবচেয়ে বড় n | Target | Typical technique |
| --- | --- | --- |
| ≤ 10 | O(n!) | permutation, backtracking |
| ≤ 20 | O(2ⁿ·n) | subset, bitmask DP |
| ≤ 500 | O(n³) | Floyd–Warshall, interval DP |
| ≤ 5 000 | O(n²) | 2-D DP, all pairs |
| ≤ 10⁶ | O(n log n) / O(n) | sorting, heap, two pointers, hashing |
| ≤ 10⁹ / 10¹⁸ | O(log n) / O(1) | binary search, math, fast power |

Interviewer constraint না দিলে **জিজ্ঞেস করো**। "যত বড় ইচ্ছে" বললে O(n) বা O(n log n) target করো।

## Amortized O(1)

`vector` ভরে গেলে capacity দ্বিগুণ করে। 8 টা `push_back` এ মোট copy হয় 7 টা, মানে প্রতিটা push এ একটার ও কম। একটা push O(n) হতে পারে (push 5 এ 4 টা item copy হয়েছে), কিন্তু **পুরো sequence এর গড়** constant। একই যুক্তিতে monotonic stack এর ভেতরের `while` loop **মোট** O(n): প্রতিটা element একবার push, সর্বোচ্চ একবার pop।

## Toolbox হিসেবে STL

| Container | ছবি | কাজে লাগে |
| --- | --- | --- |
| `vector` | নম্বর দেওয়া locker | array, adjacency list |
| `map` / `set` | sorted order এ dictionary | ordered key, `lower_bound`, O(log n) |
| `unordered_map` / `unordered_set` | coat check | "আগে দেখেছি?", count, average O(1) |
| `priority_queue` | hospital triage | সবসময় সবচেয়ে জরুরিটা আগে |
| `stack` / `queue` / `deque` | থালার স্তূপ / দোকানের লাইন | DFS, BFS, monotonic deque |

```cpp
priority_queue<int, vector<int>, greater<int>> minHeap;  // default is a max-heap
auto it = lower_bound(a.begin(), a.end(), x);          // first element >= x, on a sorted range
if (cnt.count(key)) { ... }                            // cnt[key] inside an if would INSERT key
```

Repo বারবার যে pitfall গুলো দেখায়: `int` overflow (sum ~2·10⁹ পার হলে `long long`), ভুল করে `map[key]` দিয়ে key তৈরি, আর key collide করলে `unordered_map` এর worst case O(n)।
