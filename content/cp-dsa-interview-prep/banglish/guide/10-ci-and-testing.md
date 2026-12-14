---
title: "CI: protita solution kivabe test hoy"
summary: "main() er bhitore assert, scripts/check.sh, ar GitHub Actions workflow ja protita push e eta chalay."
---

README promise kore "protita `.cpp` prottek push e CI compile kore, ar protita interview solution nijer test o chalay". Eta kivabe kaj kore dekhi.

## 1. Protita solution nijeke test kore

`dsa/` er file shudhu ekta `class Solution` na. Er `main()` example **ebong** edge case diye solution call kore `assert` kore, tarpor ekta line print kore:

```cpp
int main() {
    Solution s;
    { vector<int> a{2, 7, 11, 15}; assert((s.twoSum(a, 9) == vector<int>{0, 1})); }
    { vector<int> a{3, 3};         assert((s.twoSum(a, 6) == vector<int>{0, 1})); }  // duplicates
    { vector<int> a{-3, 4, 3, 90}; assert((s.twoSum(a, 0) == vector<int>{0, 2})); }  // negatives
    cout << "0001-two-sum: OK\n";
}
```

Kono `assert` fail korle program non-zero exit code diye abort kore. Jekhane output er order matter kore na (Group Anagrams, Top K Frequent), test compare er age sort kore. `cp-templates/` er file aro ek dhap egiye: brute force er shathe random test.

Nije ekta file chalao:

```bash
g++ -std=c++17 -O2 dsa/02-arrays-and-hashing/problems/0001-two-sum.cpp -o a && ./a
```

## 2. scripts/check.sh

[`scripts/check.sh`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/scripts/check.sh) e duita loop:

| Folder | Ki hoy | Keno |
| --- | --- | --- |
| `00-start-here/`, `dsa/`, `cp-templates/` | `-std=c++17 -O2 -Wall -Wextra` diye compile, tarpor 20 s timeout e **run**; exit 0 hote hobe | egulay self-test ache |
| `competitive-programming/` | `g++ -fsyntax-only` (ar `.c` er jonno `gcc -std=c11`) | egula stdin theke pore, tai shudhu compile hoy kina check |

```bash
if ! timeout 20 "$bin" >"$OUT/out" 2>&1; then
  echo "::error file=$f::self-test failed"; cat "$OUT/out"; fail=1; continue
fi
```

`::error file=...::` line ta GitHub Actions annotation, tai fail kora file ta shorashori commit e dekha jay. Sheshe print kore `Ran N self-tested programs, compiled M contest solutions.` ar kichu fail korle exit 1.

## 3. GitHub Actions

[`.github/workflows/ci.yml`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/.github/workflows/ci.yml) chhoto:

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

Protita push ar pull request Ubuntu te script ta chalay. README r upore badge result dekhay. [CONTRIBUTING.md](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/CONTRIBUTING.md) bole naming ar format er protita niyom eivabe enforce hoy, tai bhanga file build fail koray.

## Keno eta dorkari

- Repo theke code copy korte paro nishchinte, karon eta compile hoy ar test pass kore.
- Contest folder reorganize korar shomoy purono solution e ashol bug dhora poreche. Shegula fix kore `// FIX:` diye mark kora, shathe explanation (wrong answer, out-of-bounds read, overflow, uninitialised variable).
- Ei obhyash interview teo kaje lage: onno keu bug dhorar **age** nije chhoto test lekho, edge case shoho.

Windows e `check.sh` chalao Git Bash, WSL ba MSYS2 theke (C++17 shoho `g++` lagbe).
