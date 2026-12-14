---
title: "Core pattern: signal → pattern"
summary: "Arrays & hashing, two pointers, sliding window, stack, binary search আর linked list, statement এর শব্দ দেখে চেনা।"
---

`dsa/` এর প্রতিটা topic README তে **Signals in the problem statement** নামের একটা section আছে। Idea টা হলো: problem এর কিছু শব্দ একটা pattern এর দিকে ইশারা করে। Signal গুলো শিখলে নতুন problem আর ফাঁকা page মনে হয় না।

| Topic | Statement এ signal | Pattern |
| --- | --- | --- |
| [02 Arrays & Hashing](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/02-arrays-and-hashing) | "pair that sums to", "group", "anagram", "frequency", "count subarrays with sum k" | hash map / set, prefix sum + map |
| [03 Two Pointers](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/03-two-pointers) | sorted input, "in place", "O(1) extra space", palindrome | দুই মাথা থেকে ভেতরে, slow writer / fast reader |
| [04 Sliding Window](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/04-sliding-window) | "longest / shortest contiguous subarray / substring", "at most k" | ডানে বাড়াও, বামে ছোট করো |
| [05 Stack](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/05-stack-and-monotonic-stack) | bracket, "next greater", "days until warmer", "largest rectangle" | stack, monotonic stack |
| [06 Binary Search](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/06-binary-search) | sorted / rotated, "O(log n)", "minimum possible maximum", "smallest speed such that" | lower_bound, answer এর উপর binary search |
| [07 Linked List](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/07-linked-list) | "cycle", "middle", "n-th from the end", "reorder" | dummy head, reversal, fast & slow pointer |

## ছোট sample: hash map pass

Two Sum ([`0001-two-sum.cpp`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/dsa/02-arrays-and-hashing/problems/0001-two-sum.cpp))। Brute force প্রতিটা pair try করে, O(n²)। তার বদলে আগে দেখা value গুলো একটা notebook এ লিখে রাখো:

```cpp
unordered_map<int, int> indexOf;            // value -> index
for (int i = 0; i < (int)nums.size(); i++) {
    auto it = indexOf.find(target - nums[i]);
    if (it != indexOf.end()) return {it->second, i};
    indexOf[nums[i]] = i;                   // insert AFTER the lookup
}
```

Insert এর আগে lookup করলে একটা element নিজের সাথে pair হতে পারে না (`target = 2x` আর `x` মাত্র একটা)।

## ছোট sample: sliding window

```cpp
// Longest valid window
int l = 0, best = 0;
for (int r = 0; r < n; r++) {
    add(a[r]);
    while (!valid()) remove(a[l++]);
    best = max(best, r - l + 1);
}
```

প্রতিটা element একবার ঢোকে, একবার বের হয়, তাই nested `while` থাকলেও O(n)।

**সাবধান:** value negative হতে পারলে "subarray sum equals k" sliding window দিয়ে **হয় না**, কারণ window ছোট করলে sum সবসময় কমে না। ওখানে prefix sum + hash map কাজ করে (LC 560)।

## Answer এর উপর binary search

Statement এ "smallest capacity / speed / time such that…" থাকলে answer টা অনুমান করো আর check করো:

```cpp
long long lo = MIN_POSSIBLE, hi = MAX_POSSIBLE;
while (lo < hi) {
    long long mid = lo + (hi - lo) / 2;
    if (feasible(mid)) hi = mid;   // mid works: try smaller
    else lo = mid + 1;             // mid fails: need larger
}
```

`feasible` monotonic হতে হবে: x কাজ করলে তার চেয়ে বড় সব x ও কাজ করে।

## Monotonic stack আর linked list, এক লাইনে

- **Next greater element:** stack এ index রাখো যাদের value কমে যায়। নতুন বড় value এলে ছোটগুলো pop হয়, আর ওই নতুন value ই তাদের answer।
- **Linked list:** dummy head "প্রথম node" এর special case বাদ দেয়; `prev / cur / nxt` দিয়ে reverse; fast & slow pointer দিয়ে middle বা cycle (Floyd) বের হয়।
