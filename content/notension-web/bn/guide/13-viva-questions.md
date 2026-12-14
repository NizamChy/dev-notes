---
title: "Viva questions"
summary: "এই project নিয়ে interviewer যে প্রশ্ন করতে পারে, ছোট উত্তর সহ।"
---

**Q: Express না, Hono কেন?**
Hono web-standard `Request`/`Response`-এর উপর বানানো। একই app local-এ Node-এ (`@hono/node-server`) আর Vercel function হিসেবে কোনো বদল ছাড়া চলে। ছোট, fast, আর `zValidator` দিয়ে শুরু থেকে শেষ পর্যন্ত typed।

**Q: Frontend API-র URL না দিয়ে `/api-proxy/...` call করে কেন?**
যাতে HTTP-only session cookie first-party হয় (site-এর একই domain)। অনেক browser third-party cookie block করে। CORS preflight-ও লাগে না।

**Q: কাছের store কীভাবে খোঁজো?**
`store.location` latitude/longitude থেকে generate করা PostGIS `geography` point, GiST index সহ। Query district দিয়ে filter করে আর `ST_Distance(location, point)` দিয়ে sort করে, যেটা meter দেয়।

**Q: Browser order body-তে total পাঠায়। সেটা ব্যবহার করো?**
না। API ওই store থেকে item আবার load করে, available আর per-order limit check করে, আর shared `orderTotals` দিয়ে subtotal, discount, delivery charge হিসাব করে। Browser-এর number বাদ।

**Q: দুটো order একই code পায় না কীভাবে?**
Number আসে Postgres sequence (`nextval`) থেকে, যেটা atomic। Order আর তার line একটা transaction-এ insert হয়।

**Q: দুজন patient একই সাথে শেষ serial book করলে?**
Booking একটা transaction-এ চলে যেটা আগে `SELECT ... FOR UPDATE` দিয়ে chamber row lock করে। দ্বিতীয় request অপেক্ষা করে, তারপর দেখে slot full, আর পায় "All serials for this slot are booked"।

**Q: `order_item` product-এর title আর দাম copy করে কেন?**
এটা snapshot। পরে store product-এর নাম বা দাম বদলালেও পুরোনো order-এ যা বিক্রি হয়েছিল তাই দেখাতে হবে।

**Q: একজন store manager-কে অন্য store edit করতে দেওয়া হয় না কীভাবে?**
Merchant role-এর `user_role` row-এ `store_id` থাকে (CHECK constraint দিয়ে বাধ্য)। `hasRole` store role তখনই মানে যখন তার `store_id` route-এর store-এর সাথে মেলে। `super_admin` সব পার হয়।

**Q: SMS provider ছাড়া OTP response-এ ফেরত আসে। এটা বিপজ্জনক না?**
এটা demo behaviour, আর customer ছাড়া অন্য role-এর যে কোনো account-এর জন্য বন্ধ (`hasStaffRole` FORBIDDEN throw করে)। Staff-এর বদলে phone + password।

**Q: TanStack Query না Zustand, কীভাবে বাছো?**
Server data (store, order) TanStack Query-তে: caching, refetch, invalidation। শুধু browser-এর state (cart, session, location, theme) Zustand-এ `persist` সহ।

**Q: User-এর cart না হারিয়ে Redux সরালে কীভাবে?**
Zustand store একটা storage wrapper ব্যবহার করে যে নতুন key খালি হলে পুরোনো `persist:root` Redux data থেকে state বানায়। সব store নতুন key-তে save হলে পুরোনো key মুছে যায়। Hydration কখনো throw করে না।

**Q: Demo mode কীভাবে ঠিক করে fallback করবে কিনা?**
এটা একটা custom axios adapter। GET-এ: response নেই বা 5xx → demo data। Write-এ: শুধু 502/503 বা network error, কারণ 500 মানে write হয়ে গেছে হতে পারে। 4xx সবসময় user-এর কাছে যায়।

**Q: Shared contract কী কাজে লাগে?**
`packages/shared`-এ এক set Zod schema যেটা API (validation + type), web app (runtime check) আর test (parity + contract check) ব্যবহার করে। Field বদলালে দুই দিকেই type error দেখা দেয়।

**Q: Database server ছাড়া test কীভাবে চলে?**
PGlite: WebAssembly-তে compile করা Postgres, PostGIS সহ, Vitest-এর ভেতরে memory-তে চলে। Production-এর একই Drizzle query builder।

**Q: Id গুলো 24-char hex string কেন?**
পুরোনো backend-এর MongoDB ObjectId format-এর সাথে মেলাতে, যাতে আগের URL আর browser-এ save করা cart কাজ করে।

**Q: প্রথমে কী improve করবে?**
SMS key server-এ সরানো, Maps key restrict করা, data migration দিয়ে উল্টো lat/lng ঠিক করা, আসল payment gateway, আর সব client নতুন API-তে এলে পুরোনো field name বদলানো।
