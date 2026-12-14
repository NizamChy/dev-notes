---
title: "Interview talking points"
summary: "Interview-এ project বোঝানোর point, মুখস্থ করার script না।"
---

> মুখস্থ বলো না। Point-গুলো বোঝো, নিজের ভাষায় বলো, আর পারলে code খুলে দেখাও।

## Q1. এক মিনিটে project

- বাংলাদেশের জন্য Bangla-first organic food shop: ৯টা category, weight variant সহ ৫০টা product, Cash on Delivery
- Next.js 16 (App Router, Cache Components, server actions), Supabase (Postgres, Auth, Storage), Tailwind v4, Netlify
- Storefront, cart, checkout, order number + phone দিয়ে tracking, আর order, product, category, home page আর dashboard সহ admin panel
- Browser কখনো database-এ যায় না: RLS on, policy নেই, সবকিছু secret key সহ server action দিয়ে

## Q2. Order কীভাবে নিরাপদে হয়

- Cart-এ শুধু slug, weight আর qty; checkout form শুধু এগুলো পাঠায়
- `placeOrder` catalog থেকে আবার দাম হিসাব করে, delivery charge নেয় server-এর zone list থেকে
- একটা Postgres function `place_order` এক transaction-এ order, item insert করে আর stock কমায়
- কোনো counted weight শূন্যের নিচে গেলে `out_of_stock:<slug>:<label>` raise, সব rollback; দুজন একসাথে শেষ packet কিনলে এটাই সামলায়
- Order number `PZ` + ঢাকার date + 4 random digit; unique violation (`23505`)-এ আবার try

## Q3. Caching

- `"use cache"` + `cacheTag("products")` + `cacheLife("max")`: shop page static থাকে
- Admin edit, stock বদলানো order আর cancel `updateTag` call করে, তাই change সাথে সাথে দেখায়, কোনো timer নেই
- সব product-এর একটা cached list; `getProduct` আর `productsIn` সেটা filter করে

## Q4. Admin security

- Supabase Auth password login plus `ADMIN_EMAILS` allowlist; admin না হলে সাথে সাথে sign out
- `proxy.ts` শুধু `/admin/*`-এ session refresh করে, optimistic layer হিসেবে
- প্রতিটা admin page আর server action-এর শুরুতে `requireAdmin()`, কারণ server action public endpoint
- `server-only` import secret-key client-কে browser bundle থেকে দূরে রাখে

## Q5. ইচ্ছা করে database-এ করা কাজ

- Check (phone regex, length, qty 1-50) TypeScript check-এর পেছনে শেষ পাহারা
- Stock প্রতিটা variant-এর JSONB-তে; `adjust_stock` `jsonb_set` দিয়ে edit করে, order ঠিক রাখে
- `set_order_status`: cancel-এ stock ফেরত, reopen-এ আবার বের (clamp), `for update` lock
- `dashboard_stats`: যোগফল, `generate_series` দিয়ে daily series, ঢাকার দিন, আগের period-এর সাথে তুলনা

## Q6. এরপর কী করব

- Online payment (bKash / SSLCommerz) আর courier API (README list-এ আগেই আছে)
- Checkout আর tracking-এ rate limiting (এগুলো public form)
- SQL function আর checkout action-এর test
- Repeat buyer order history চাইলে customer account
