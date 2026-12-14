---
title: "Core pattern: signal → pattern"
summary: "Arrays & hashing, two pointers, sliding window, stack, binary search ar linked list, statement er shobdo dekhe chena."
---

`dsa/` er protita topic README te **Signals in the problem statement** namer ekta section ache. Idea ta holo: problem er kichu shobdo ekta pattern er dike ishara kore. Signal gula shikhle notun problem ar faka page mone hoy na.

| Topic | Statement e signal | Pattern |
| --- | --- | --- |
| [02 Arrays & Hashing](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/02-arrays-and-hashing) | "pair that sums to", "group", "anagram", "frequency", "count subarrays with sum k" | hash map / set, prefix sum + map |
| [03 Two Pointers](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/03-two-pointers) | sorted input, "in place", "O(1) extra space", palindrome | dui matha theke bhitore, slow writer / fast reader |
| [04 Sliding Window](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/04-sliding-window) | "longest / shortest contiguous subarray / substring", "at most k" | dane barao, bame chhoto koro |
| [05 Stack](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/05-stack-and-monotonic-stack) | bracket, "next greater", "days until warmer", "largest rectangle" | stack, monotonic stack |
| [06 Binary Search](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/06-binary-search) | sorted / rotated, "O(log n)", "minimum possible maximum", "smallest speed such that" | lower_bound, answer er upor binary search |
| [07 Linked List](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/07-linked-list) | "cycle", "middle", "n-th from the end", "reorder" | dummy head, reversal, fast & slow pointer |

## Chhoto sample: hash map pass

Two Sum ([`0001-two-sum.cpp`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/dsa/02-arrays-and-hashing/problems/0001-two-sum.cpp)). Brute force protita pair try kore, O(n²). Tar bodole age dekha value gula ekta notebook e likhe rakho:

```cpp
unordered_map<int, int> indexOf;            // value -> index
for (int i = 0; i < (int)nums.size(); i++) {
    auto it = indexOf.find(target - nums[i]);
    if (it != indexOf.end()) return {it->second, i};
    indexOf[nums[i]] = i;                   // insert AFTER the lookup
}
```

Insert er age lookup korle ekta element nijer shathe pair hote pare na (`target = 2x` ar `x` matro ekta).

## Chhoto sample: sliding window

```cpp
// Longest valid window
int l = 0, best = 0;
for (int r = 0; r < n; r++) {
    add(a[r]);
    while (!valid()) remove(a[l++]);
    best = max(best, r - l + 1);
}
```

Protita element ekbar dhoke, ekbar ber hoy, tai nested `while` thakleo O(n).

**Shabdhan:** value negative hote parle "subarray sum equals k" sliding window diye **hoy na**, karon window chhoto korle sum shobshomoy kome na. Okhane prefix sum + hash map kaj kore (LC 560).

## Answer er upor binary search

Statement e "smallest capacity / speed / time such that…" thakle answer ta anuman koro ar check koro:

```cpp
long long lo = MIN_POSSIBLE, hi = MAX_POSSIBLE;
while (lo < hi) {
    long long mid = lo + (hi - lo) / 2;
    if (feasible(mid)) hi = mid;   // mid works: try smaller
    else lo = mid + 1;             // mid fails: need larger
}
```

`feasible` monotonic hote hobe: x kaj korle tar cheye boro shob x o kaj kore.

## Monotonic stack ar linked list, ek line e

- **Next greater element:** stack e index rakho jader value kome jay. Notun boro value ashle chhoto gula pop hoy, ar oi notun value i tader answer.
- **Linked list:** dummy head "prothom node" er special case bad dey; `prev / cur / nxt` diye reverse; fast & slow pointer diye middle ba cycle (Floyd) ber hoy.
