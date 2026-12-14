---
title: "Viva তে কী জিজ্ঞেস করতে পারে"
summary: "16টা সম্ভাব্য প্রশ্ন আর উত্তরের মূল কথা। Flashcard এ practice করতে পারো।"
---

| প্রশ্ন | উত্তরের মূল কথা |
| --- | --- |
| Page object কেন? | Locator আর action এক জায়গায়; UI বদলালে একবার ঠিক করলেই হয়, spec user story এর মতো পড়া যায় |
| `new XPage(page)` না করে fixture কেন? | Boilerplate নেই, lazy বানানো, প্রতি test এ নিজের `page` এর সাথে একটা instance |
| `expectLoaded()` কী করে? | একটা assertion যেটা প্রমাণ করে page render হয়েছে; `goto()` সবসময় এটা call করে |
| `beforeEach` login না করে setup project কেন? | প্রতি run এ প্রতি role একবার login; test signed in অবস্থায় শুরু; fast আর flaky login কম |
| `storageState` এ কী থাকে? | Context এর cookie আর localStorage, JSON হিসেবে save, নতুন context এ load |
| Setup এ cookie assert কেন? | ভাঙা login খালি state save করত, আর প্রতিটা test confusing ভাবে fail করত |
| Storefront spec কীভাবে signed in হয়? | `customerTest` import করে, যেটা `storageState` fixture কে customer file দিয়ে override করে |
| CSS এর বদলে `getByRole` কেন? | User যা দেখে তাই মেলে, styling বদলালেও টিকে, accessibility bug ধরে |
| Web-first assertion কী? | `expect(locator)...` pass বা timeout না হওয়া পর্যন্ত retry করে; sleep লাগে না |
| Local এ retry 0, CI তে 1 কেন? | Local এ flake দেখা; CI তে remote demo এর network blip সামলানো |
| `trace: 'on-first-retry'` কেন? | Fail করা attempt এর জন্য পুরো trace, সব test trace করার খরচ ছাড়া |
| Sharding কী করে? | Test গুলো machine এ ভাগ করে; মোট সময় ≈ সবচেয়ে slow shard |
| CI তে blob reporter কেন? | Blob report জোড়া যায়, HTML যায় না। `merge-reports` একটা HTML report বানায় |
| `fail-fast: false` কেন? | অন্য shard চলতে থাকে, তাই এক run এ সব failure দেখা যায় |
| Secret কীভাবে handle হয়? | Local এ `.env` (git-ignored), CI তে repository secret; শুধু `env.ts` `process.env` পড়ে |
| Test data ধাক্কা কীভাবে এড়ানো? | Unique tag সহ `buildShopper()`; প্রতি flow এ এক product; `PLACE_ORDERS` guard |
