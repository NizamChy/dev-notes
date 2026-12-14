---
title: "Dynamic programming, greedy ar intervals"
summary: "DP er 4 ta proshno, top-down bonam bottom-up, greedy kokhon safe, ar interval e age sort tarpor sweep."
---

Shoptah 9–11: [14 DP 1D](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/14-dynamic-programming-1d), [15 DP 2D](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/15-dynamic-programming-2d), [16 Greedy](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/16-greedy) ar [17 Intervals](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/dsa/17-intervals).

## Kokhon DP er gondho pao

- "Count the number of ways…", "minimum / maximum cost…", "is it possible…" **ebong** choice gula ekta arektar upor nirbhor kore (chhoto counterexample e greedy fail kore).
- Brute force ekta choice er tree (nao / bad dao), ar eki subproblem onek branch e ashe.
- Shobdo: subsequence, partition, decode, climb / jump, knapsack.

## 4 ta proshno

1. **State:** age shadharon bhashay lekho. "`dp[i]` = prothom `i` ta character decode korar upay er shongkha."
2. **Transition:** **shesh decision** er kotha bhabo (shesh step, shesh coin, item `i` neya hoyeche kina?).
3. **Base case:** "ways" er jonno `dp[0] = 1`, "min cost" er jonno `0`, impossible er jonno `INF`.
4. **Order ar answer:** emon order e bhoro jate protita dependency ready thake, tarpor bolo kon cell answer.

```cpp
// Climbing stairs: dp[i] = dp[i-1] + dp[i-2], kept in two variables
long long a = 1, b = 1;          // dp[0], dp[1]
for (int i = 2; i <= n; i++) { long long c = a + b; a = b; b = c; }
return b;
```

| | Top-down (memo) | Bottom-up (table) |
| --- | --- | --- |
| Subidha | derive kora shobcheye shohoj | recursion depth limit nai, space bachano shohoj |
| Oshubidha | n ~ 10⁵ e stack overflow | fill order khuje ber korte hoy |
| Interview tip | ekhan theke shuru | "space e better?" jiggesh korle switch |

**2D DP** er jonno: duita string eki shathe tulona (edit distance, LCS), dane/niche jaowa grid, `[l, r]` er upor interval DP (**shesh** action er kotha bhabo), state machine `dp[day][mode]`, ba `n ≤ 20` hole bitmask DP. Knapsack e loop er direction i thik kore: niche dike = 0/1, upore dike = unbounded.

## Greedy

Signal: "minimum / maximum number of…" ar ekta spushto order (end time, value dhore), ar `n` 10⁵–10⁶ hole O(n²) DP cholbe na.

```cpp
// Max non-overlapping intervals: sort by END, keep whatever starts after the last kept end
sort(v.begin(), v.end(), [](auto& a, auto& b) { return a[1] < b[1]; });
long long lastEnd = LLONG_MIN; int kept = 0;
for (auto& iv : v) if (iv[0] >= lastEnd) { ++kept; lastEnd = iv[1]; }
```

Greedy er **proof** lage (exchange argument: onno je kono choice ke greedy choice diye bodlale kokhono kharap hoy na). Prove korte na parle chhoto counterexample khojo; pele DP te jao.

## Intervals

Signal: `[start, end]` er list, booking, "overlap", "merge", "minimum rooms / arrows". Pray shobshomoy **age sort**:

```cpp
sort(v.begin(), v.end());   // by start
for (auto& iv : v)
    if (!out.empty() && iv[0] <= out.back()[1]) out.back()[1] = max(out.back()[1], iv[1]);
    else out.push_back(iv);
```

Closed interval `[a,b]` ar `[c,d]` er overlap: `max(a, c) <= min(b, d)`. "Minimum meeting rooms" = +1 / −1 event er upor sweep line, ba end time er min-heap.
