---
title: "Viva-তে কী জিজ্ঞেস করতে পারে"
summary: "১৬টা সম্ভাব্য প্রশ্ন আর উত্তরের মূল point। Flashcard-এ practice করো।"
---

| প্রশ্ন | উত্তরের মূল point |
| --- | --- |
| Browser কেন কখনো Supabase call করে না? | RLS on, policy নেই, তাই public key কিছুই করতে পারে না; সব access secret key সহ server action-এ; validate-এর জায়গা একটা |
| Server-এ আবার দাম হিসাব কেন? | Hidden input আর localStorage edit করা যায়; দাম আর delivery charge আসে catalog আর `site.ts` থেকে |
| Order-এর জন্য Postgres function কেন? | Order + item + stock এক transaction-এ; হয় সব, নয় কিছুই না, item ছাড়া order হয় না |
| শেষ packet-এর দুজন ক্রেতা কীভাবে সামলানো? | `place_order`-এর ভেতরে stock কমে; শূন্যের নিচে গেলে raise আর rollback; row update একটা একটা করে হয় |
| Stock variant JSON-এর ভেতরে কেন? | Stock weight অনুযায়ী; variant সবসময় product-এর সাথে পড়া; `stock` key নেই = গোনা হয় না |
| Checkout-এ `23505` মানে কী? | `order_no`-এ unique violation; নতুন number বানাও আর আবার try, ৪ বার পর্যন্ত |
| `order_items`-এর products-এ FK নেই কেন? | এটা নাম, weight আর দামের snapshot; product বদলালে বা delete হলেও পুরনো order ঠিক |
| Tracking তথ্য leak আটকায় কীভাবে? | Order number + phone এক query-তে; "order নেই" আর "phone ভুল"-এ একই message; শুধু নিরাপদ column select |
| `"use cache"` + `cacheLife("max")` + `updateTag` কী করে? | Tag সহ চিরকাল cache; admin edit বা stock change-এ tag clear; সময় দিয়ে revalidate নেই |
| proxy.ts বনাম requireAdmin? | Proxy `/admin/*`-এ cookie refresh আর আগেই redirect করে; `requireAdmin` প্রতিটা page আর action-এ আসল JWT + allowlist check করে |
| `import "server-only"` কেন? | Client component import করলে build error, তাই secret key browser-এ পৌঁছায় না |
| Admin search থেকে `, ( ) % *` কেন ফেলা? | `or()` PostgREST filter syntax use করে; raw input condition জুড়তে পারত (filter injection) |
| Order cancel হলে stock-এর কী হয়? | `set_order_status` ফেরত যোগ করে; reopen-এ আবার বের, 0-তে clamp; `for update` lock দুবার গোনা আটকায় |
| Dashboard SQL-এ কেন? | সব order Node-এ আনতে হয় না; এক JSON result; `generate_series` খালি দিন ভরে |
| `at time zone 'Asia/Dhaka'` কেন? | `created_at` UTC; shop-এর "আজ" হলো ঢাকার দিন (UTC+6) |
| Browser-এ ছবি ছোট কেন? | Phone-এর ছবি বড়; 1200 px WEBP mobile data-তে দ্রুত upload; server তবুও type আর 5 MB check করে |
