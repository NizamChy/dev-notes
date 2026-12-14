---
title: "Trees, graphs, heaps and backtracking"
summary: "Recursion that returns one value and records another, BFS vs DFS, topological sort, heaps for top-k and the choose-explore-undo shape."
---

Weeks 6–9 of the roadmap: topics [08 Trees](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/08-trees), [09 Tries](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/09-tries), [10 Heaps](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/10-heaps-and-priority-queue), [11 Backtracking](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/11-backtracking), [12 Graphs](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/12-graphs) and [13 Advanced Graphs](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/13-advanced-graphs).

## Trees

Signals: "root", "subtree", "ancestor", "leaf", "level", "depth". In a **BST**, in-order traversal gives sorted order. "Level by level" or "right side view" → BFS. "Longest / max-sum path" → DFS.

Most tree problems are one of these recursion shapes:

| Pattern | Returns to parent | Records on the side | Problems |
| --- | --- | --- | --- |
| Plain aggregate | height / size / sum | – | 104, 110 |
| Return one, record another | best single downward arm | best path that bends here | 543, 124 |
| Found-pointer | p, q, LCA or null | – | 236 |
| State passed down | – | count / validity | 1448, 98 |

**Tries** (topic 09): "prefix", "starts with", "autocomplete", or a binary trie for "maximum XOR of a pair".

## Graphs

| Signal | Tool |
| --- | --- |
| "minimum steps" with equal-cost moves, grids | **BFS** |
| "order to take courses", "dependencies" | **topological sort** (Kahn) |
| "are these connected", "number of groups" | **Union-Find (DSU)** |
| "spreads from several places at once" | **multi-source BFS** |
| weighted, "minimum cost" | **Dijkstra** (non-negative), Bellman-Ford (negative) |
| "connect everything cheaply" | **MST** (Kruskal / Prim) |

```cpp
vector<int> dist(n, -1);
queue<int> q; q.push(src); dist[src] = 0;
while (!q.empty()) {
    int u = q.front(); q.pop();
    for (int v : adj[u]) if (dist[v] == -1) { dist[v] = dist[u] + 1; q.push(v); }  // mark on push
}
```

Mark a node as visited **when you push it**, not when you pop it. Otherwise the same node goes into the queue many times. Kahn's topological sort detects a cycle for free: if fewer than `n` nodes come out, there is a cycle.

## Heaps

Signals: "k-th largest", "top k", "k closest", "merge k sorted", "median of a stream". Keep a **min-heap of size k** for the k largest: O(n log k) instead of sorting everything. Median of a stream = two heaps (max-heap for the low half, min-heap for the high half).

## Backtracking

Signals: "return **all**…", "generate every…", small n (≤ 10–20), Sudoku, N-Queens, word search in a grid.

```cpp
void backtrack(State& s, Result& res) {
    if (isComplete(s)) { res.push_back(s.path); return; }
    for (Choice c : candidates(s)) {
        if (!valid(s, c)) continue;   // prune early
        apply(s, c);                   // choose
        backtrack(s, res);             // explore
        undo(s, c);                    // un-choose
    }
}
```

If the question asks only for the **count** or the **best** value, check whether DP works first. Backtracking lists everything, DP does not need to.
