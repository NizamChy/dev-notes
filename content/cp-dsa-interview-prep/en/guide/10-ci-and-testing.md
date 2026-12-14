---
title: "CI: how every solution is tested"
summary: "Asserts inside main(), scripts/check.sh, and the GitHub Actions workflow that runs it on every push."
---

The README promises "every `.cpp` here is compiled by CI on each push, and every interview solution also runs its own tests". Here is how that works.

## 1. Each solution tests itself

A `dsa/` file is not just a `class Solution`. Its `main()` calls the solution on the examples **and** on edge cases with `assert`, then prints a line:

```cpp
int main() {
    Solution s;
    { vector<int> a{2, 7, 11, 15}; assert((s.twoSum(a, 9) == vector<int>{0, 1})); }
    { vector<int> a{3, 3};         assert((s.twoSum(a, 6) == vector<int>{0, 1})); }  // duplicates
    { vector<int> a{-3, 4, 3, 90}; assert((s.twoSum(a, 0) == vector<int>{0, 2})); }  // negatives
    cout << "0001-two-sum: OK\n";
}
```

If an `assert` fails, the program aborts with a non-zero exit code. Where the output order doesn't matter (Group Anagrams, Top K Frequent), the tests sort before comparing. `cp-templates/` files go further: random tests against a brute force.

Run one file yourself:

```bash
g++ -std=c++17 -O2 dsa/02-arrays-and-hashing/problems/0001-two-sum.cpp -o a && ./a
```

## 2. scripts/check.sh

[`scripts/check.sh`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/scripts/check.sh) has two loops:

| Folder | What happens | Why |
| --- | --- | --- |
| `00-start-here/`, `dsa/`, `cp-templates/` | compile with `-std=c++17 -O2 -Wall -Wextra`, then **run** with a 20 s timeout; must exit 0 | they have self-tests |
| `competitive-programming/` | `g++ -fsyntax-only` (and `gcc -std=c11` for `.c`) | these read stdin, so they are only checked to compile |

```bash
if ! timeout 20 "$bin" >"$OUT/out" 2>&1; then
  echo "::error file=$f::self-test failed"; cat "$OUT/out"; fail=1; continue
fi
```

The `::error file=...::` line is a GitHub Actions annotation, so the failing file shows up directly on the commit. At the end it prints `Ran N self-tested programs, compiled M contest solutions.` and exits 1 if anything failed.

## 3. GitHub Actions

[`.github/workflows/ci.yml`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/.github/workflows/ci.yml) is short:

```yaml
on:
  push:
  pull_request:
jobs:
  build-and-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: g++ --version
      - run: bash scripts/check.sh
```

Every push and pull request runs the script on Ubuntu. The badge at the top of the README shows the result. [CONTRIBUTING.md](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/CONTRIBUTING.md) says every naming and format rule is enforced this way, so a broken file fails the build.

## Why this matters

- You can copy code from the repo knowing it compiles and passes its tests.
- When the contest folder was reorganised, real bugs turned up in old solutions. They were fixed and marked `// FIX:` with an explanation (wrong answer, out-of-bounds reads, overflow, uninitialised variables).
- The habit carries into interviews: write your own small tests, including edge cases, **before** someone else finds the bug.

On Windows, run `check.sh` from Git Bash, WSL or MSYS2 (it needs `g++` with C++17).
