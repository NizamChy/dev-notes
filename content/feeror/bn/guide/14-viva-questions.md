---
title: "Viva-তে কী জিজ্ঞেস করতে পারে"
summary: "16টা সম্ভাব্য প্রশ্ন আর উত্তরের মূল point। Flashcard-এ practice করতে পারো।"
---

| প্রশ্ন | উত্তরের মূল point |
| --- | --- |
| Medusa কেন না? | Always-on server + Redis; free tier ঘুমায় → প্রথম load 30-60 s। Serverless Next.js + Neon ঘুমায় না। ADR 0001 |
| Monorepo কেন? | দুইটা app schema, auth আর business rule share করে; একটা change দুইটাতেই দেখা যায়; একটা CI |
| Package build ছাড়া `.ts` পাঠায় কেন? | `exports` source-এ point করে, `transpilePackages` app-এ compile করে; dist আবার build করতে হয় না |
| Integer poisha কেন? | Float-এ গোলমাল (`0.1 + 0.2`); integer ঠিক ঠিক যোগ হয়; শুধু কিনারায় convert |
| Cookie cart কেন, আর তাতে দাম নেই কেন? | Guest, প্রতিটা add-এ DB write নেই, ছোট; user cookie edit করতে পারে, তাই দাম সবসময় আবার পড়া |
| Checkout কীভাবে oversell আটকায়? | Transaction-এর ভেতরে conditional `UPDATE ... WHERE stock >= q`; 0 row → throw → rollback |
| Reserve-এর আগে line sort কেন? | প্রতিটা checkout একই order-এ lock করে → deadlock নেই |
| HTTP driver না, Neon `Pool` কেন? | HTTP interactive transaction চালাতে পারে না; checkout-এ একটা transaction-এ পড়া-decide-লেখা লাগে |
| `db` Proxy কেন? | প্রথম use-এ তৈরি, তাই `DATABASE_URL` ছাড়া import crash করে না (CI); `globalThis`-এ একটা pool |
| Order item snapshot কেন? | পরে product edit করলে পুরনো order আর invoice কখনো বদলাবে না |
| changeOrderStatus-এ `FOR UPDATE` কী করে? | Order row lock করে; দ্বিতীয় একসাথে change wait করে তারপর `canTransition`-এ fail, দুইবার restock হয় না |
| Cancel-এ stock-এর কী হয়? | প্রতিটা item-এর quantity ফেরত যোগ + reason আর actor সহ `inventory_movements` row |
| Admin কীভাবে protected? | Proxy দেখে session cookie আছে কিনা; প্রতিটা page ও action-এ rank check সহ `requireRole` |
| Role-এ `input: false` কেন? | না হলে client sign-up-এ `role: "admin"` পাঠাতে পারত |
| Admin কীভাবে storefront cache refresh করে? | Bearer secret সহ `/api/revalidate`-এ POST; `revalidateTag("catalog")`; fail হলে শুধু log |
| `timingSafeEqual` কেন? | `===` প্রথম অমিলেই ফেরত আসে; সময় দিয়ে secret leak হতে পারে |
