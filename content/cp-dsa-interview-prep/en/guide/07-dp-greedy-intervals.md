---
title: "Dynamic programming, greedy and intervals"
summary: "The 4 DP questions, top-down vs bottom-up, when greedy is safe, and the sort-then-sweep habit for intervals."
---

Weeks 9–11: [14 DP 1D](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/14-dynamic-programming-1d), [15 DP 2D](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/15-dynamic-programming-2d), [16 Greedy](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/16-greedy) and [17 Intervals](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/17-intervals).

## When it smells like DP

- "Count the number of ways…", "minimum / maximum cost…", "is it possible…" **and** the choices interact (greedy fails on a small counterexample).
- The brute force is a tree of choices (take / skip) and the same subproblem shows up in many branches.
- Words: subsequence, partition, decode, climb / jump, knapsack.

## The 4 questions

1. **State:** write it in English first. "`dp[i]` = number of ways to decode the first `i` characters."
2. **Transition:** think about the **last decision** (last step, last coin, is item `i` taken?).
3. **Base case:** `dp[0] = 1` for "ways", `0` for "min cost", `INF` for impossible.
4. **Order and answer:** fill so every dependency is ready, then name the answer cell.

```cpp
// Climbing stairs: dp[i] = dp[i-1] + dp[i-2], kept in two variables
long long a = 1, b = 1;          // dp[0], dp[1]
for (int i = 2; i <= n; i++) { long long c = a + b; a = b; b = c; }
return b;
```

| | Top-down (memo) | Bottom-up (table) |
| --- | --- | --- |
| Pros | easiest to derive | no recursion depth limit, easy to save space |
| Cons | stack overflow at n ~ 10⁵ | you must find a fill order |
| Interview tip | start here | switch when asked "better on space?" |

For **2D DP**: two strings compared together (edit distance, LCS), a grid moving right/down, interval DP over `[l, r]` (think about the **last** action), a state machine `dp[day][mode]`, or bitmask DP when `n ≤ 20`. In knapsack the loop direction decides it: downward = 0/1, upward = unbounded.

## Greedy

Signals: "minimum / maximum number of…" with an obvious order (by end time, by value), and `n` up to 10⁵–10⁶ rules out O(n²) DP.

```cpp
// Max non-overlapping intervals: sort by END, keep whatever starts after the last kept end
sort(v.begin(), v.end(), [](auto& a, auto& b) { return a[1] < b[1]; });
long long lastEnd = LLONG_MIN; int kept = 0;
for (auto& iv : v) if (iv[0] >= lastEnd) { ++kept; lastEnd = iv[1]; }
```

Greedy needs a **proof** (exchange argument: swapping any other choice for the greedy one is never worse). If you can't argue it, try a small counterexample; if one exists, go to DP.

## Intervals

Signals: a list of `[start, end]`, bookings, "overlap", "merge", "minimum rooms / arrows". Almost always **sort first**:

```cpp
sort(v.begin(), v.end());   // by start
for (auto& iv : v)
    if (!out.empty() && iv[0] <= out.back()[1]) out.back()[1] = max(out.back()[1], iv[1]);
    else out.push_back(iv);
```

Overlap of closed intervals `[a,b]` and `[c,d]`: `max(a, c) <= min(b, d)`. "Minimum meeting rooms" = a sweep line over +1 / −1 events, or a min-heap of end times.
