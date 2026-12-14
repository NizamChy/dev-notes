---
title: "CI: প্রতিটা solution কীভাবে test হয়"
summary: "main() এর ভেতরে assert, scripts/check.sh, আর GitHub Actions workflow যা প্রতিটা push এ এটা চালায়।"
---

README promise করে "প্রতিটা `.cpp` প্রতিটা push এ CI compile করে, আর প্রতিটা interview solution নিজের test ও চালায়"। এটা কীভাবে কাজ করে দেখি।

## 1. প্রতিটা solution নিজেকে test করে

`dsa/` এর file শুধু একটা `class Solution` না। এর `main()` example **এবং** edge case দিয়ে solution call করে `assert` করে, তারপর একটা লাইন print করে:

```cpp
int main() {
    Solution s;
    { vector<int> a{2, 7, 11, 15}; assert((s.twoSum(a, 9) == vector<int>{0, 1})); }
    { vector<int> a{3, 3};         assert((s.twoSum(a, 6) == vector<int>{0, 1})); }  // duplicates
    { vector<int> a{-3, 4, 3, 90}; assert((s.twoSum(a, 0) == vector<int>{0, 2})); }  // negatives
    cout << "0001-two-sum: OK\n";
}
```

কোনো `assert` fail করলে program non-zero exit code দিয়ে abort করে। যেখানে output এর order গুরুত্বপূর্ণ না (Group Anagrams, Top K Frequent), test compare এর আগে sort করে। `cp-templates/` এর file আরও এক ধাপ এগিয়ে: brute force এর সাথে random test।

নিজে একটা file চালাও:

```bash
g++ -std=c++17 -O2 dsa/02-arrays-and-hashing/problems/0001-two-sum.cpp -o a && ./a
```

## 2. scripts/check.sh

[`scripts/check.sh`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/scripts/check.sh) এ দুটো loop:

| Folder | কী হয় | কেন |
| --- | --- | --- |
| `00-start-here/`, `dsa/`, `cp-templates/` | `-std=c++17 -O2 -Wall -Wextra` দিয়ে compile, তারপর 20 s timeout এ **run**; exit 0 হতে হবে | এগুলোতে self-test আছে |
| `competitive-programming/` | `g++ -fsyntax-only` (আর `.c` এর জন্য `gcc -std=c11`) | এগুলো stdin থেকে পড়ে, তাই শুধু compile হয় কিনা check |

```bash
if ! timeout 20 "$bin" >"$OUT/out" 2>&1; then
  echo "::error file=$f::self-test failed"; cat "$OUT/out"; fail=1; continue
fi
```

`::error file=...::` লাইনটা GitHub Actions annotation, তাই fail করা file টা সরাসরি commit এ দেখা যায়। শেষে print করে `Ran N self-tested programs, compiled M contest solutions.` আর কিছু fail করলে exit 1।

## 3. GitHub Actions

[`.github/workflows/ci.yml`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/.github/workflows/ci.yml) ছোট:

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

প্রতিটা push আর pull request Ubuntu তে script টা চালায়। README র উপরে badge result দেখায়। [CONTRIBUTING.md](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/CONTRIBUTING.md) বলে naming আর format এর প্রতিটা নিয়ম এভাবে enforce হয়, তাই ভাঙা file build fail করায়।

## কেন এটা দরকারি

- Repo থেকে code copy করতে পারো নিশ্চিন্তে, কারণ এটা compile হয় আর test pass করে।
- Contest folder reorganize করার সময় পুরনো solution এ আসল bug ধরা পড়েছে। সেগুলো fix করে `// FIX:` দিয়ে mark করা, সাথে explanation (wrong answer, out-of-bounds read, overflow, uninitialised variable)।
- এই অভ্যাস interview তেও কাজে লাগে: অন্য কেউ bug ধরার **আগে** নিজে ছোট test লেখো, edge case সহ।

Windows এ `check.sh` চালাও Git Bash, WSL বা MSYS2 থেকে (C++17 সহ `g++` লাগবে)।
