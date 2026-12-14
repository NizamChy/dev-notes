---
title: "Core patterns: signal → pattern"
summary: "Arrays & hashing, two pointers, sliding window, stack, binary search and linked list, recognised from words in the statement."
---

Every topic README in `dsa/` has a **Signals in the problem statement** section. The idea: certain words in a problem point to a pattern. Learn the signals, and a new problem stops being a blank page.

| Topic | Signal in the statement | Pattern |
| --- | --- | --- |
| [02 Arrays & Hashing](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/02-arrays-and-hashing) | "pair that sums to", "group", "anagram", "frequency", "count subarrays with sum k" | hash map / set, prefix sum + map |
| [03 Two Pointers](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/03-two-pointers) | sorted input, "in place", "O(1) extra space", palindrome | ends moving inward, slow writer / fast reader |
| [04 Sliding Window](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/04-sliding-window) | "longest / shortest contiguous subarray / substring", "at most k" | grow right, shrink left |
| [05 Stack](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/05-stack-and-monotonic-stack) | brackets, "next greater", "days until warmer", "largest rectangle" | stack, monotonic stack |
| [06 Binary Search](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/06-binary-search) | sorted / rotated, "O(log n)", "minimum possible maximum", "smallest speed such that" | lower_bound, binary search on the answer |
| [07 Linked List](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/07-linked-list) | "cycle", "middle", "n-th from the end", "reorder" | dummy head, reversal, fast & slow pointers |

## A tiny sample: the hash map pass

Two Sum ([`0001-two-sum.cpp`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/dsa/02-arrays-and-hashing/problems/0001-two-sum.cpp)). Brute force tries every pair, O(n²). Instead, keep a notebook of values already seen:

```cpp
unordered_map<int, int> indexOf;            // value -> index
for (int i = 0; i < (int)nums.size(); i++) {
    auto it = indexOf.find(target - nums[i]);
    if (it != indexOf.end()) return {it->second, i};
    indexOf[nums[i]] = i;                   // insert AFTER the lookup
}
```

Looking up before inserting stops an element from pairing with itself (`target = 2x` with a single `x`).

## A tiny sample: the sliding window

```cpp
// Longest valid window
int l = 0, best = 0;
for (int r = 0; r < n; r++) {
    add(a[r]);
    while (!valid()) remove(a[l++]);
    best = max(best, r - l + 1);
}
```

Each element enters once and leaves once, so it is O(n) even with the nested `while`.

**Careful:** a sliding window does **not** solve "subarray sum equals k" when values can be negative, because shrinking the window no longer always lowers the sum. Prefix sums + a hash map work there (LC 560).

## Binary search on the answer

When the statement says "smallest capacity / speed / time such that…", guess the answer and check it:

```cpp
long long lo = MIN_POSSIBLE, hi = MAX_POSSIBLE;
while (lo < hi) {
    long long mid = lo + (hi - lo) / 2;
    if (feasible(mid)) hi = mid;   // mid works: try smaller
    else lo = mid + 1;             // mid fails: need larger
}
```

`feasible` must be monotonic: if x works, every larger x works.

## Monotonic stack and linked list in one line each

- **Next greater element:** keep indices on a stack whose values decrease. A new larger value pops every smaller one, and that value is their answer.
- **Linked list:** a dummy head removes the "first node" special case; `prev / cur / nxt` reverses; fast & slow pointers find the middle or a cycle (Floyd).
