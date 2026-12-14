---
title: "Tree, graph, heap আর backtracking"
summary: "যে recursion একটা value return করে আর আরেকটা record করে, BFS বনাম DFS, topological sort, top-k এর জন্য heap আর choose-explore-undo shape।"
---

Roadmap এর সপ্তাহ 6–9: topic [08 Trees](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/08-trees), [09 Tries](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/09-tries), [10 Heaps](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/10-heaps-and-priority-queue), [11 Backtracking](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/11-backtracking), [12 Graphs](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/12-graphs) আর [13 Advanced Graphs](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/13-advanced-graphs)।

## Tree

Signal: "root", "subtree", "ancestor", "leaf", "level", "depth"। **BST** তে in-order traversal sorted order দেয়। "Level by level" বা "right side view" → BFS। "Longest / max-sum path" → DFS।

বেশিরভাগ tree problem এই recursion shape গুলোর একটা:

| Pattern | Parent কে return করে | পাশে record করে | Problem |
| --- | --- | --- | --- |
| Plain aggregate | height / size / sum | – | 104, 110 |
| একটা return, আরেকটা record | সবচেয়ে ভালো একটা নিচে নামার arm | এখানে বেঁকে যাওয়া best path | 543, 124 |
| Found-pointer | p, q, LCA বা null | – | 236 |
| State নিচে পাঠানো | – | count / validity | 1448, 98 |

**Trie** (topic 09): "prefix", "starts with", "autocomplete", বা "maximum XOR of a pair" এর জন্য binary trie।

## Graph

| Signal | Tool |
| --- | --- |
| সমান cost এর move এ "minimum steps", grid | **BFS** |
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

Node কে visited mark করো **push করার সময়**, pop এর সময় না। না হলে একই node queue তে বারবার ঢোকে। Kahn এর topological sort বিনা খরচে cycle ধরে: `n` এর কম node বের হলে cycle আছে।

## Heap

Signal: "k-th largest", "top k", "k closest", "merge k sorted", "median of a stream"। k টা বড়র জন্য **size k এর min-heap** রাখো: সব sort না করে O(n log k)। Stream এর median = দুটো heap (নিচের অর্ধেকের জন্য max-heap, উপরের অর্ধেকের জন্য min-heap)।

## Backtracking

Signal: "return **all**…", "generate every…", ছোট n (≤ 10–20), Sudoku, N-Queens, grid এ word search।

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

প্রশ্ন যদি শুধু **count** বা **best** value চায়, আগে দেখো DP কাজ করে কিনা। Backtracking সব list করে, DP র সেটা করতে হয় না।
