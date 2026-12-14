---
title: "Tree, graph, heap ar backtracking"
summary: "Je recursion ekta value return kore ar arekta record kore, BFS bonam DFS, topological sort, top-k er jonno heap ar choose-explore-undo shape."
---

Roadmap er shoptah 6–9: topic [08 Trees](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/08-trees), [09 Tries](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/09-tries), [10 Heaps](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/10-heaps-and-priority-queue), [11 Backtracking](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/11-backtracking), [12 Graphs](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/12-graphs) ar [13 Advanced Graphs](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/13-advanced-graphs).

## Tree

Signal: "root", "subtree", "ancestor", "leaf", "level", "depth". **BST** te in-order traversal sorted order dey. "Level by level" ba "right side view" → BFS. "Longest / max-sum path" → DFS.

Beshirbhag tree problem ei recursion shape gular ekta:

| Pattern | Parent ke return kore | Pashe record kore | Problem |
| --- | --- | --- | --- |
| Plain aggregate | height / size / sum | – | 104, 110 |
| Ekta return, arekta record | shobcheye bhalo ekta niche namar arm | ekhane beke jaowa best path | 543, 124 |
| Found-pointer | p, q, LCA ba null | – | 236 |
| State niche pathano | – | count / validity | 1448, 98 |

**Trie** (topic 09): "prefix", "starts with", "autocomplete", ba "maximum XOR of a pair" er jonno binary trie.

## Graph

| Signal | Tool |
| --- | --- |
| shoman cost er move e "minimum steps", grid | **BFS** |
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

Node ke visited mark koro **push korar shomoy**, pop er shomoy na. Na hole eki node queue te bar bar dhuke. Kahn er topological sort free te cycle dhore: `n` er kom node ber hole cycle ache.

## Heap

Signal: "k-th largest", "top k", "k closest", "merge k sorted", "median of a stream". k ta boro er jonno **size k er min-heap** rakho: shob sort na kore O(n log k). Stream er median = duita heap (nicher ordheker jonno max-heap, uporer ordheker jonno min-heap).

## Backtracking

Signal: "return **all**…", "generate every…", chhoto n (≤ 10–20), Sudoku, N-Queens, grid e word search.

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

Proshno jodi shudhu **count** ba **best** value chay, age dekho DP kaj kore kina. Backtracking shob list kore, DP r sheta korte hoy na.
