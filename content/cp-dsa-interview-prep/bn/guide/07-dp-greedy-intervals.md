---
title: "Dynamic programming, greedy আর intervals"
summary: "DP এর 4 টা প্রশ্ন, top-down বনাম bottom-up, greedy কখন safe, আর interval এ আগে sort তারপর sweep।"
---

সপ্তাহ 9–11: [14 DP 1D](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/14-dynamic-programming-1d), [15 DP 2D](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/15-dynamic-programming-2d), [16 Greedy](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/16-greedy) আর [17 Intervals](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/17-intervals)।

## কখন DP এর গন্ধ পাও

- "Count the number of ways…", "minimum / maximum cost…", "is it possible…" **এবং** choice গুলো একটা আরেকটার উপর নির্ভর করে (ছোট counterexample এ greedy fail করে)।
- Brute force একটা choice এর tree (নাও / বাদ দাও), আর একই subproblem অনেক branch এ আসে।
- শব্দ: subsequence, partition, decode, climb / jump, knapsack।

## 4 টা প্রশ্ন

1. **State:** আগে সাধারণ ভাষায় লেখো। "`dp[i]` = প্রথম `i` টা character decode করার উপায়ের সংখ্যা।"
2. **Transition:** **শেষ decision** এর কথা ভাবো (শেষ step, শেষ coin, item `i` নেওয়া হয়েছে কিনা?)।
3. **Base case:** "ways" এর জন্য `dp[0] = 1`, "min cost" এর জন্য `0`, impossible এর জন্য `INF`।
4. **Order আর answer:** এমন order এ ভরো যাতে প্রতিটা dependency ready থাকে, তারপর বলো কোন cell answer।

```cpp
// Climbing stairs: dp[i] = dp[i-1] + dp[i-2], kept in two variables
long long a = 1, b = 1;          // dp[0], dp[1]
for (int i = 2; i <= n; i++) { long long c = a + b; a = b; b = c; }
return b;
```

| | Top-down (memo) | Bottom-up (table) |
| --- | --- | --- |
| সুবিধা | derive করা সবচেয়ে সহজ | recursion depth limit নেই, space বাঁচানো সহজ |
| অসুবিধা | n ~ 10⁵ এ stack overflow | fill order খুঁজে বের করতে হয় |
| Interview tip | এখান থেকে শুরু | "space এ better?" জিজ্ঞেস করলে switch |

**2D DP** এর জন্য: দুটো string একসাথে তুলনা (edit distance, LCS), ডানে/নিচে যাওয়া grid, `[l, r]` এর উপর interval DP (**শেষ** action এর কথা ভাবো), state machine `dp[day][mode]`, বা `n ≤ 20` হলে bitmask DP। Knapsack এ loop এর direction ই ঠিক করে: নিচের দিকে = 0/1, উপরের দিকে = unbounded।

## Greedy

Signal: "minimum / maximum number of…" আর একটা স্পষ্ট order (end time, value ধরে), আর `n` 10⁵–10⁶ হলে O(n²) DP চলবে না।

```cpp
// Max non-overlapping intervals: sort by END, keep whatever starts after the last kept end
sort(v.begin(), v.end(), [](auto& a, auto& b) { return a[1] < b[1]; });
long long lastEnd = LLONG_MIN; int kept = 0;
for (auto& iv : v) if (iv[0] >= lastEnd) { ++kept; lastEnd = iv[1]; }
```

Greedy এর **proof** লাগে (exchange argument: অন্য যেকোনো choice কে greedy choice দিয়ে বদলালে কখনো খারাপ হয় না)। Prove করতে না পারলে ছোট counterexample খোঁজো; পেলে DP তে যাও।

## Intervals

Signal: `[start, end]` এর list, booking, "overlap", "merge", "minimum rooms / arrows"। প্রায় সবসময় **আগে sort**:

```cpp
sort(v.begin(), v.end());   // by start
for (auto& iv : v)
    if (!out.empty() && iv[0] <= out.back()[1]) out.back()[1] = max(out.back()[1], iv[1]);
    else out.push_back(iv);
```

Closed interval `[a,b]` আর `[c,d]` এর overlap: `max(a, c) <= min(b, d)`। "Minimum meeting rooms" = +1 / −1 event এর উপর sweep line, বা end time এর min-heap।
