---
title: "Beginner path: 00-start-here"
summary: "DSA, CP আর interview সহজ কথায়, order এ পড়ার 6 টা page, 7-step method আর judge এর verdict।"
---

যদি কখনো programming problem solve না করে থাকো, [`00-start-here/`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/00-start-here) থেকে শুরু করো। এটা কিছুই ধরে নেয় না: একটা computer (বা শুধু browser), দিনে 1–3 ঘণ্টা আর ধৈর্য।

## তিনটা শব্দ

- **DSA** (Data Structures and Algorithms): data structure data এমনভাবে রাখে যাতে কিছু কাজ fast হয়, algorithm হলো step-by-step recipe। এটা problem solving এর "grammar"।
- **CP** (competitive programming): একটা খেলা। তুমি code submit করো, **judge** secret test এ চালায় আর কয়েক সেকেন্ডে result দেয়।
- **Google coding interview**: প্রায় 45 মিনিটে problem বোঝা, idea আর তার speed বলা, IDE ছাড়া clean code লেখা, আর হাতে test করা।

```text
        DSA  (the knowledge)
       /    \
      v      v
   CP         Interview problems
 (speed,       (communication,
  accuracy)     clean code, trade-offs)
```

DSA দুটোর জন্যই লাগে। CP ভালো training ground আর bonus, কিন্তু Google এর জন্য বাধ্যতামূলক না। Interview practice আলাদা skill, কারণ একজন মানুষ তোমার চিন্তা করা দেখে।

## এই order এ পড়ো

| # | Page | কী পাবে |
| --- | --- | --- |
| 01 | [setup](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/01-setup.md) | compiler (MSYS2 + VS Code, Code::Blocks, Linux/macOS বা online), প্রথম program, file থেকে input পড়া |
| 02 | [cpp-basics](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/02-cpp-basics.md) | দরকারি C++, `code/` এ run করা যায় এমন file সহ |
| 03 | [how-online-judges-work](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/03-how-online-judges-work.md) | verdict, constraint, fast I/O, WA debug করা |
| 04 | [problem-solving-method](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/04-problem-solving-method.md) | 7-step method, 3 টা worked example সহ |
| 05 | [first-100-problems](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/05-first-100-problems.md) | 6 stage এ ~100 problem, সহজটা আগে |
| 06 | [faq](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/06-faq.md) | সৎ উত্তর (language, rating, degree, consistency) |

## Verdict

| Verdict | মানে | সাধারণ কারণ |
| --- | --- | --- |
| **AC** | সব test pass | — |
| **WA** | কোনো test এ output ভুল | ভুল idea, edge case, overflow, test case এর মাঝে reset না করা |
| **TLE** | অনেক slow | constraint এর তুলনায় algorithm slow, infinite loop, slow I/O |
| **MLE** | বেশি memory | বিশাল array, deep recursion |
| **RE** | crash | out of bounds, শূন্য দিয়ে ভাগ, stack overflow |
| **CE** | compile হয়নি | typo, ভুল language select |

"WA on test 1" মানে তোমার output sample এর সাথেও মেলেনি। আগে local এ check করো।

## 7-step method

1. Statement দুবার পড়ো (*distinct*, *at most*, *subsequence* এর মতো শব্দ খেয়াল করো)।
2. Task টা এক লাইনে নিজের ভাষায় লেখো।
3. Sample হাতে solve করো, সাথে নিজের একটা ছোট example।
4. Constraint পড়ে complexity budget ঠিক করো (sum 2·10⁹ পার হলে `long long`)।
5. আগে brute force, তারপর improve।
6. Edge case এ idea টা হাতে test করো।
7. Clean code লেখো, test করো, submit করো।

Example, **Watermelon (CF 4A)**: answer YES শুধু যখন `w` even **এবং** `w > 2`। ফাঁদটা হলো `w = 2` (1 + 1, দুটোই odd), আর এটা শুধু ছোট case হাতে try করলেই ধরা পড়ে।

```cpp
int w; cin >> w;
cout << (w % 2 == 0 && w > 2 ? "YES" : "NO") << "\n";
```

## যে নিয়মগুলো মাস বাঁচায়

- Code নিজে type করো, copy-paste না।
- Hint দেখার আগে 20–40 মিনিট try করো।
- Solution পড়ার পর বন্ধ করে পরের দিন memory থেকে আবার লেখো।
- একটা notebook রাখো: problem → এক লাইনে key idea → আমার ভুল।
- Intensity র চেয়ে consistency ভালো: প্রতিদিন 1 ঘণ্টা, এক শনিবার 10 ঘণ্টার চেয়ে ভালো।
