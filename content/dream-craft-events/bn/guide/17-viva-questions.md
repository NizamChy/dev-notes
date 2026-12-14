---
title: "Viva তে কী জিজ্ঞেস করতে পারে"
summary: "16 টা সম্ভাব্য প্রশ্ন আর উত্তরের মূল কথা। Flashcard এ practice করতে পারো।"
---

| প্রশ্ন | উত্তরের মূল কথা |
| --- | --- |
| Browser সরাসরি Express এ call করে না কেন? | Next.js rewrite → same origin → first-party cookie, CORS preflight নেই, proxy.ts cookie পড়তে পারে |
| দুইটা token কেন? | Access ছোট মেয়াদ (বাতিল করা যায় না বলে); refresh লম্বা, DB তে, revoke করা যায় |
| Token localStorage এ না রেখে cookie তে কেন? | httpOnly → JS পড়তে পারে না → XSS এ চুরি হয় না |
| Refresh token DB তে plain না কেন? | DB leak হলেও login করা যায় না; random 48 byte, তাই bcrypt না, HMAC ই যথেষ্ট |
| বাতিল refresh token আবার আসলে? | চুরি ধরা পড়ল → user এর সব refresh token revoke |
| JWT valid, তবু DB থেকে role কেন? | Role change/deactivate সাথে সাথে কাজে লাগবে, 15 min অপেক্ষা না |
| অন্যের booking id দিলে 403 না 404 কেন? | 403 বলে দেয় booking আছে; 404 কিছুই বলে না |
| Seat booking এ না, payment এ কমায় কেন? | Unpaid booking seat আটকিয়ে "sold out" বানাবে না |
| Oversell কীভাবে আটকানো? | `updateMany where seatsSold <= total - qty` + `count === 0` → 409, transaction rollback |
| দুইবার pay করলে? | Booking update `where status in [PENDING, FAILED]` → দ্বিতীয়টা count 0 → 409 |
| Order এ price client থেকে না কেন? | DevTools এ বদলানো যায়; server DB থেকে price নেয় |
| Order status ভুল দিকে গেলে? | `transitions` map; allowed না হলে 400 |
| `req.query` এ না রেখে `res.locals` কেন? | Express 5 এ `req.query` read-only getter |
| Image disk এ না DB তে কেন? | Vercel filesystem ephemeral; sharp দিয়ে ছোট WebP |
| Dashboard এ 5 টা query একসাথে 401 পেলে? | একটা refresh promise share হয়; নয়তো rotation reuse detection logout করে দিত |
| Migration এ unpooled URL কেন? | PgBouncer transaction mode এ advisory lock/লম্বা transaction ঠিক চলে না |
