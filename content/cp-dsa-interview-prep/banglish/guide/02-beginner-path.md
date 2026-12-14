---
title: "Beginner path: 00-start-here"
summary: "DSA, CP ar interview shohoj kothay, order e porar 6 ta page, 7-step method ar judge er verdict."
---

Jodi kokhono programming problem solve na kore thako, [`00-start-here/`](https://github.com/NizamChy/cp-dsa-interview-prep/tree/main/00-start-here) theke shuru koro. Eta kichui dhore ney na: ekta computer (ba shudhu browser), dine 1–3 ghonta ar dhoirjo.

## Tinta shobdo

- **DSA** (Data Structures and Algorithms): data structure data emon bhabe rakhe jate kichu kaj fast hoy, algorithm holo step-by-step recipe. Eta problem solving er "grammar".
- **CP** (competitive programming): ekta khela. Tumi code submit koro, **judge** secret test e chalay ar koyek second e result dey.
- **Google coding interview**: pray 45 minute e problem bujha, idea ar tar speed bola, IDE chhara clean code lekha, ar hate test kora.

```text
        DSA  (the knowledge)
       /    \
      v      v
   CP         Interview problems
 (speed,       (communication,
  accuracy)     clean code, trade-offs)
```

DSA duitar jonnoi lage. CP bhalo training ground ar bonus, kintu Google er jonno must na. Interview practice alada skill, karon ekjon manush tomar chinta kora dekhe.

## Ei order e poro

| # | Page | Ki paba |
| --- | --- | --- |
| 01 | [setup](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/01-setup.md) | compiler (MSYS2 + VS Code, Code::Blocks, Linux/macOS ba online), prothom program, file theke input pora |
| 02 | [cpp-basics](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/02-cpp-basics.md) | dorkari C++, `code/` e run kora jay emon file shoho |
| 03 | [how-online-judges-work](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/03-how-online-judges-work.md) | verdict, constraint, fast I/O, WA debug kora |
| 04 | [problem-solving-method](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/04-problem-solving-method.md) | 7-step method, 3 ta worked example shoho |
| 05 | [first-100-problems](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/05-first-100-problems.md) | 6 stage e ~100 problem, shohoj ta age |
| 06 | [faq](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/00-start-here/06-faq.md) | shot uttor (language, rating, degree, consistency) |

## Verdict

| Verdict | Mane | Shadharon karon |
| --- | --- | --- |
| **AC** | shob test pass | — |
| **WA** | kono test e output bhul | bhul idea, edge case, overflow, test case er majhe reset na kora |
| **TLE** | onek slow | constraint er tulonay algorithm slow, infinite loop, slow I/O |
| **MLE** | beshi memory | bishal array, deep recursion |
| **RE** | crash | out of bounds, zero diye bhag, stack overflow |
| **CE** | compile hoy nai | typo, bhul language select |

"WA on test 1" mane tomar output sample er shatheo mile nai. Age local e check koro.

## 7-step method

1. Statement duibar poro (*distinct*, *at most*, *subsequence* er moto shobdo kheyal koro).
2. Task ta ek line e nijer bhashay lekho.
3. Sample hate kore solve koro, plus nijer ekta chhoto example.
4. Constraint pore complexity budget thik koro (sum 2·10⁹ par hole `long long`).
5. Age brute force, tarpor improve.
6. Edge case e idea ta hate test koro.
7. Clean code lekho, test koro, submit koro.

Example, **Watermelon (CF 4A)**: answer YES shudhu jokhon `w` even **ebong** `w > 2`. Fand ta holo `w = 2` (1 + 1, duitai odd), ar eta shudhu chhoto case hate try korlei dhora pore.

```cpp
int w; cin >> w;
cout << (w % 2 == 0 && w > 2 ? "YES" : "NO") << "\n";
```

## Je niyom gula mash bachay

- Code nije type koro, copy-paste na.
- Hint dekhar age 20–40 minute try koro.
- Solution porar por bondho kore porer din memory theke abar lekho.
- Ekta notebook rakho: problem → ek line e key idea → amar bhul.
- Intensity r cheye consistency bhalo: protidin 1 ghonta, ek shonibar 10 ghonta r cheye bhalo.
