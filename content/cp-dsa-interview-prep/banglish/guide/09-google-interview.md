---
title: "Google interview"
summary: "Hiring pipeline, 45 minute er coding script, STAR story diye Googleyness, ar system design er basics."
---

Shob kichu ache [`interview/`](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/README.md) e. Repo nijei bole process er details shomoyer shathe bodlay ar desh, role, level bhede alada, tai eta "typically" hishebe nao ar recruiter er kache confirm koro.

## Pipeline

```text
application / referral → recruiter screen (15–30 min) → online assessment (some roles)
→ phone/video screen (45 min coding) → onsite loop (4–5 × 45 min)
→ hiring committee (you are not there) → team matching → offer
```

Level: **L3** = new grad (strong coding, system design shadharonoto lage na), **L4** = ~2–5 bochor (prayi ekta design round), **L5** = senior (design khub jhoruri). Charta jinish score hoy: **General Cognitive Ability**, **Role-Related Knowledge**, **Leadership** ar **Googleyness**.

## 45 minute er coding script

| Minute | Phase | Output |
| --- | --- | --- |
| 0–3 | Intro | — |
| 3–8 | **Clarify** | nijer bhashay bolo, input, size, edge case jiggesh koro; assumption likhe rakho |
| 8–10 | **Examples** | ekta normal + ekta edge case, hate solve |
| 10–13 | **Brute force** | ek line + Big-O (code korbe na) |
| 13–20 | **Optimize** | approach + complexity, **interviewer er shathe agree kore** |
| 20–35 | **Code** | clean code, non-obvious ongsho bole bole |
| 35–40 | **Test** | dry-run, edge case, thanda mathay bug fix |
| 40–45 | Follow-up / tomar proshno | — |

Optimize korar shomoy nijeke jiggesh koro: Kon kaj repeat hocche? (precompute / hash map) Kono order ache? (sort, two pointers, binary search) Bar bar best ta lagbe? (heap) Connection niye? (graph) Overlapping subproblem shoho choice? (DP) Answer anuman kore check kora jay? (answer er upor binary search) n ≤ 20? (bitmask / backtracking)

> Chup kore kora shothik solution, bole bole kora solution er cheye **kom** score pay. Interviewer shudhu ta i likhte pare ja tumi bolo ar koro.

Tumi likhbe plain doc e, autocomplete ar compiler chhara. Tai shoptah 13 theke roadmap thik oivabe, jore jore bole practice korte bole.

## Googleyness & Leadership

Puro 45 minute er ekta round, onnogular motoi score hoy. Eta khoje: ambiguity te shachchhondo, bias to action, collaboration, ownership, user ke age rakha, humility ar thik kaj kora. New grad er jonno leadership mane **influence ar initiative**, manush manage kora na.

**STAR** diye uttor dao:

| Ongsho | Bhag | Ki thakbe |
| --- | --- | --- |
| Situation | ~10% | 1–2 line context |
| Task | ~10% | *tomar* dayitto |
| Action | ~60% | **tumi** ki korecho ar keno. "We" na, "I" bolo |
| Result | ~20% | number, ki shikhecho, ki bodlate |

**8 ta shotti golper bank** banao ja shob dhoroner proshno cover kore (protita 2–3 minute). ICPC team contest, internship, open source ar TA kaj bhalo source.

## System design basics

L4+ er jonno jhoruri, L3 er follow-up eo kaje lage. Fundamentals: load balancing, caching, CDN, SQL bonam NoSQL, replication, sharding, CAP, message queue, rate limiting, consistent hashing, back-of-the-envelope hishab.

| Minute | Step |
| --- | --- |
| 0–5 | requirement (functional + non-functional) |
| 5–10 | estimate: user, QPS, storage |
| 10–15 | API |
| 15–20 | data model, SQL bonam NoSQL |
| 20–30 | high-level design (box ar main request flow) |
| 30–40 | shobcheye kothin ongsho niye deep dive |
| 40–45 | bottleneck ar trade-off |

Protibar choice korar shomoy trade-off ta bolo. Chhoyta worked outline: URL shortener, rate limiter, news feed, chat, web crawler, typeahead.

Folder e aro ache: [CS fundamentals Q&A](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/05-cs-fundamentals-qa.md), [resume](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/06-resume-and-application.md), [mock interview plan](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/07-mock-interview-plan.md) (shoptahe 2 ta mock, 1–4 rubric) ar [final-week checklist](https://github.com/NizamChy/cp-dsa-interview-prep/blob/main/interview/08-final-week-checklist.md).
