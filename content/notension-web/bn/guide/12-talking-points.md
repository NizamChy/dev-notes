---
title: "Talking points: interview-এ NoTension কীভাবে বলব"
summary: "30 second-এর pitch, যে decision গুলো defend করা যায়, trade-off, আর পরের কাজ।"
---

## 30 second-এর pitch

> "NoTension বাংলাদেশের জন্য একটা multi-service marketplace: grocery, medicine, food, fashion, doctor booking আর local service, সব একটা Next.js 16 site-এ। এটা একটা Turborepo monorepo, Hono API, Drizzle আর Postgres/PostGIS-এর উপর। দুটো app একটা Zod contract package ধরে build হয়, তাই UI যা আশা করে API তার থেকে সরে যেতে পারে না। দাম সবসময় server-এ হিসাব হয়, auth হলো Better Auth দিয়ে phone OTP আর staff-এর জন্য role-based access, আর axios adapter-এ বানানো demo mode API বন্ধ থাকলেও site চালু রাখে।"

## যে decision গুলো বুঝিয়ে বলার মতো

1. **একই contract-এর পেছনে backend নতুন করে বানানো।** নতুন API পুরোনো path-এ পুরোনো shape-এ উত্তর দেয়, module ধরে। পুরো সময় UI চলছে; parity test এটা প্রমাণ করে।
2. **এক Zod contract, তিন কাজ।** API-তে request validation, handler-এ typed response, browser-এ runtime check (dev-এ strict, prod-এ warn)।
3. **Server-side pricing।** Client-এর total বাদ। একই `orderTotals` দুই দিকেই চলে, তাই যা দেখো তাই save হয়।
4. **`module` enum সহ একটা `store` table**, আর GiST index সহ PostGIS generated `location` column। Nearest-store meter-এ একটা SQL query।
5. **Concurrency database-এ সামলানো।** Sequence থেকে order code, order + line একটা transaction-এ, doctor serial `SELECT ... FOR UPDATE`-এর নিচে।
6. **Web domain দিয়ে proxy**, যাতে session cookie first-party।
7. **কয়েক স্তরের security।** HTTP-only session cookie, CHECK constraint সহ store-scoped role, staff-এর জন্য echo করা OTP নেই, protected super admin।
8. **Safe write সহ demo mode।** Read যে কোনো server error-এ fallback; write শুধু যখন request নিশ্চিত পৌঁছায়নি।
9. **ধাপে ধাপে migration।** Redux → Zustand আর JS → TypeScript অনেক ছোট PR-এ, browser-এর save করা data মুছে না ফেলে migrate করে।

## যে trade-off স্বীকার করব

- পুরোনো field name (`paymet_method`, `min_purchage_amount`) রাখা দেখতে খারাপ, কিন্তু এর কারণে সরানোর সময় UI বদলাতে হয়নি। এগুলো পরিষ্কার করা আলাদা ধাপ।
- Warn mode-এ production-এ web app unvalidated data ফেরত দেয়: strictness-এর চেয়ে availability বেছে নেওয়া।
- Demo order আর booking memory-তে থাকে, reload-এ হারিয়ে যায়।
- README-তে জানা gap: session store-এ latitude/longitude দুবার রাখা আর একটা hook-এ উল্টো পাঠানো (ঠিক করতে data migration লাগবে), একটা `NEXT_PUBLIC_` SMS key যেটা server-এ সরানো দরকার, আর এখনো online payment নেই (payment method শুধু record হয়)।

## পরের কাজ

README roadmap থেকে: payment gateway (SSLCommerz / bKash / Nagad), background job দিয়ে order status notification, object storage-এ file upload, customer নিজে order cancel, আর আসল All Care booking।

## যে number বলা যায়

- 6টা customer module + 12 role-এর admin panel।
- API, web আর shared package সব TypeScript; CI প্রতিটা PR-এ lint, typecheck, unit test, build আর Playwright চালায়।
- ~570 commit, বেশিরভাগ pull request দিয়ে।
