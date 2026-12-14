---
title: "The beginner path: 00-start-here"
summary: "DSA, CP and interviews in plain words, the six pages to read in order, the 7-step method and the judge verdicts."
---

If you have never solved a programming problem, start with [`00-start-here/`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/00-start-here). It assumes nothing: a computer (or just a browser), 1–3 hours a day and patience.

## Three words

- **DSA** (Data Structures and Algorithms): a data structure stores data so some jobs become fast, an algorithm is a step-by-step recipe. It is the "grammar" of problem solving.
- **CP** (competitive programming): a sport. You submit code, a **judge** runs it on secret tests and replies within seconds.
- **The Google coding interview**: about 45 minutes to understand a problem, explain an idea and its speed, write clean code without an IDE, and test it by hand.

```text
        DSA  (the knowledge)
       /    \
      v      v
   CP         Interview problems
 (speed,       (communication,
  accuracy)     clean code, trade-offs)
```

DSA is needed for both. CP is a strong training ground and a bonus, but not required for Google. Interview practice is a separate skill, because a human watches you think.

## Read in this order

| # | Page | What you get |
| --- | --- | --- |
| 01 | [setup](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/01-setup.md) | compiler (MSYS2 + VS Code, Code::Blocks, Linux/macOS or online), first program, reading input from a file |
| 02 | [cpp-basics](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/02-cpp-basics.md) | the C++ you need, with runnable files in `code/` |
| 03 | [how-online-judges-work](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/03-how-online-judges-work.md) | verdicts, constraints, fast I/O, debugging a WA |
| 04 | [problem-solving-method](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/04-problem-solving-method.md) | the 7-step method with 3 worked examples |
| 05 | [first-100-problems](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/05-first-100-problems.md) | ~100 problems in 6 stages, easiest first |
| 06 | [faq](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/06-faq.md) | honest answers (language, rating, degree, consistency) |

## Verdicts

| Verdict | Meaning | Usual cause |
| --- | --- | --- |
| **AC** | all tests passed | — |
| **WA** | wrong output on some test | wrong idea, edge case, overflow, not resetting between test cases |
| **TLE** | too slow | algorithm too slow for the constraints, infinite loop, slow I/O |
| **MLE** | too much memory | huge arrays, deep recursion |
| **RE** | crashed | out of bounds, division by zero, stack overflow |
| **CE** | did not compile | typo, wrong language selected |

"WA on test 1" means your output does not even match the sample. Check it locally first.

## The 7-step method

1. Read the statement twice (watch words like *distinct*, *at most*, *subsequence*).
2. Rewrite the task in one sentence.
3. Work the samples by hand, plus one tiny example of your own.
4. Read the constraints and set a complexity budget (`long long` if sums pass 2·10⁹).
5. Brute force first, then improve.
6. Test the idea by hand on edge cases.
7. Code cleanly, test, submit.

Example, **Watermelon (CF 4A)**: the answer is YES only when `w` is even **and** `w > 2`. The trap is `w = 2` (1 + 1, both odd), and you only find it by trying small cases by hand.

```cpp
int w; cin >> w;
cout << (w % 2 == 0 && w > 2 ? "YES" : "NO") << "\n";
```

## Rules that save months

- Type the code yourself, don't copy-paste.
- Try for 20–40 minutes before looking at a hint.
- After reading a solution, close it and rewrite it from memory the next day.
- Keep a notebook: problem → key idea in one line → my mistake.
- Consistency beats intensity: 1 hour every day beats 10 hours on one Saturday.
