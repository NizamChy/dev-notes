---
title: "Viva তে কী জিজ্ঞেস করতে পারে"
summary: "18টা সম্ভাব্য প্রশ্ন আর উত্তরের মূল কথা। Flashcard এ practice করতে পারো।"
---

| প্রশ্ন | উত্তরের মূল কথা |
| --- | --- |
| `/api` Next.js দিয়ে proxy কেন? | Cookie first-party, `SameSite=Lax` কাজ করে, CORS নেই, API URL server এ থাকে |
| দুইটা token কেন? | ছোট JWT = প্রতিটা request এ DB lookup নেই; লম্বা refresh token = DB তে থাকে বলে revoke করা যায় |
| Refresh token এর শুধু hash কেন? | DB leak হলেও কাজে লাগার মতো token পায় না; random 48 byte token এর জন্য SHA-256 যথেষ্ট |
| Reuse detection সহ refresh-token rotation কী? | প্রতিটা refresh পুরনো token revoke করে; revoke হওয়া token আবার দেখা গেলে চুরি → পুরো family revoke |
| 10 second grace window কেন? | দুইটা tab একসাথে refresh করলে user logout হওয়া উচিত না |
| অজানা email এ dummy bcrypt hash কেন? | থাকা আর না থাকা email এ একই timing → user enumeration নেই |
| CSRF কীভাবে সামলানো? | `SameSite=Lax` cookie + non-GET request এ `Origin`/`Referer` allow-list |
| Private post এ 403 না, 404 কেন? | 403 দিলে post যে আছে সেটা confirm হয়ে যায় |
| Feed এ `OR` এর বদলে `UNION ALL` কেন? | প্রতিটা branch নিজের index এ হেঁটে N row এ থামে; `OR` একটা sorted index ব্যবহার করতে পারে না |
| Keyset বনাম OFFSET pagination? | OFFSET row পড়ে ফেলে দেয়, নতুন post এলে সরে যায়; keyset সোজা `(created_at, id) < cursor` এ লাফ দেয় |
| Cursor এ `id` কেন? | দুইটা row এর `created_at` এক হলে tie-breaker |
| Like idempotent কীভাবে? | `PUT`/`DELETE`, composite PK, `skipDuplicates`; row বদলালেই শুধু counter নড়ে |
| Denormalised counter কেন? | Feed কখনো `COUNT(*)` চালায় না; same transaction এ update করে ঠিক রাখা |
| Feed এ N+1 কীভাবে আটকাও? | `IN (...ids)` দিয়ে batch query আর recent liker এর জন্য একটা `LATERAL` query |
| শুধু এক level reply কেন? | সোজা query আর UI; reply এর reply `parentId` হিসেবে root পায় |
| Fan-out on write বনাম read? | Write: read সস্তা, বড় author এ দামি; read: উল্টো। Follower limit দিয়ে hybrid |
| Redis বন্ধ হলে? | `withRedis` fallback দেয়; timeline SQL থেকে আসে। ধীর, কিন্তু ভুল না |
| `FOR UPDATE SKIP LOCKED` কেন? | অনেক worker একসাথে আলাদা job claim করতে পারে, block বা দুইবার চালানো ছাড়া |
