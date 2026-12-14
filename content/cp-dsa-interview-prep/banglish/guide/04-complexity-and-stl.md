---
title: "Complexity ar C++ STL"
summary: "Constraint pore complexity bachai, ek table e amortized cost, ar toolbox hishebe STL."
---

Topic [`dsa/01-complexity-and-cpp-stl`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/01-complexity-and-cpp-stl) duita skill shekhay ja je kono pattern er age lage: **constraint theke dorkari complexity anuman kora**, ar **C++ e sheta shohoje lekha**. Protita snippet [`stl-cheatsheet.cpp`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/dsa/01-complexity-and-cpp-stl/problems/stl-cheatsheet.cpp) e assert kora ache.

## Big-O mane growth, second na

1 000 page er phone book e ekta naam khuja:

- Page by page: **O(n)**. Page dwigun, kaj dwigun.
- Majhkhane khulo, abar ordhek koro: **O(log n)**. 1 000 page ≈ 10 step, 1 000 000 page ≈ 20.
- Protita page ke baki shob page er shathe milano: **O(n²)**. Page dwigun, kaj chargun.

Niyom: constant bad dao (`3n² + 10n log n` → `O(n²)`), nested loop gun hoy, por por block jog hoy, ekadhik input nijer variable rakhe (BFS = `O(V + E)`, grid = `O(R·C)`).

## Constraint dekhe algorithm bachai

Judge second e pray **10⁸ ta simple operation** kore.

| Shobcheye boro n | Target | Typical technique |
| --- | --- | --- |
| ≤ 10 | O(n!) | permutation, backtracking |
| ≤ 20 | O(2ⁿ·n) | subset, bitmask DP |
| ≤ 500 | O(n³) | Floyd–Warshall, interval DP |
| ≤ 5 000 | O(n²) | 2-D DP, all pairs |
| ≤ 10⁶ | O(n log n) / O(n) | sorting, heap, two pointers, hashing |
| ≤ 10⁹ / 10¹⁸ | O(log n) / O(1) | binary search, math, fast power |

Interviewer constraint na dile **jiggesh koro**. "Joto boro icche" bolle O(n) ba O(n log n) target koro.

## Amortized O(1)

`vector` bhore gele capacity dwigun kore. 8 ta `push_back` e mot copy hoy 7 ta, mane protita push e ekta r o kom. Ekta push O(n) hote pare (push 5 e 4 ta item copy hoyeche), kintu **puro sequence er gor** constant. Eki juktite monotonic stack er bhitorer `while` loop **mot** O(n): protita element ekbar push, shorbochcho ekbar pop.

## Toolbox hishebe STL

| Container | Chobi | Kaje lage |
| --- | --- | --- |
| `vector` | number deya locker | array, adjacency list |
| `map` / `set` | sorted order e dictionary | ordered key, `lower_bound`, O(log n) |
| `unordered_map` / `unordered_set` | coat check | "age dekhechi?", count, average O(1) |
| `priority_queue` | hospital triage | shobshomoy shobcheye jhoruri ta age |
| `stack` / `queue` / `deque` | thalar stup / dokaner line | DFS, BFS, monotonic deque |

```cpp
priority_queue<int, vector<int>, greater<int>> minHeap;  // default is a max-heap
auto it = lower_bound(a.begin(), a.end(), x);          // first element >= x, on a sorted range
if (cnt.count(key)) { ... }                            // cnt[key] inside an if would INSERT key
```

Repo barbar je pitfall gula dekhay: `int` overflow (sum ~2·10⁹ par hole `long long`), bhul kore `map[key]` diye key toiri, ar key collide korle `unordered_map` er worst case O(n).
