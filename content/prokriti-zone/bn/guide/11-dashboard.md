---
title: "SQL-এ হিসাব করা dashboard"
summary: "একটা dashboard_stats function sales, order, daily chart, best seller আর zone দেয়, ঢাকার calendar দিনে।"
---

## Database-এ কেন

সহজ উপায় হলো সব order Node-এ এনে যোগ করা। প্রতিটা নতুন order-এ এটা আরও ধীরে হয়। তার বদলে একটা SQL function যোগ করে আর একটা JSON object return করে।

```ts
// src/app/admin/(panel)/dashboard/page.tsx
const range = RANGES.find((r) => r.key === sp.range) ?? RANGES[2];
const to = dhakaToday();
const from = shiftDay(to, 1 - range.days);
const [res, products] = await Promise.all([
  serviceClient().rpc("dashboard_stats", { p_from: from, p_to: to }),
  listAllProducts(),
]);
```

Range: আজ, ৭, ৩০ (default) আর ৯০ দিন, URL-এর `?range=` থেকে।

## ঢাকার time-এ দিন

```sql
-- supabase/migrations/20261203000000_dashboard.sql
with bounds as (
  select
    (p_from::timestamp at time zone 'Asia/Dhaka') as t0,
    ((p_to + 1)::timestamp at time zone 'Asia/Dhaka') as t1,
    ((p_from - (p_to - p_from + 1))::timestamp at time zone 'Asia/Dhaka') as p0
),
cur as (select o.* from public.orders o, bounds b where o.created_at >= b.t0 and o.created_at < b.t1),
prev as (select o.* from public.orders o, bounds b where o.created_at >= b.p0 and o.created_at < b.t0),
sold as (select * from cur where status <> 'cancelled')
```

- `created_at` `timestamptz` (UTC-তে store)। Shop-এর "আজ" মানে ঢাকার দিন (UTC+6)। `at time zone 'Asia/Dhaka'` local midnight-কে ঠিক UTC মুহূর্তে বদলায়।
- `>= t0 and < t1` (half-open range) midnight দুবার গোনা আটকায়।
- `prev` হলো ঠিক আগের সমান লম্বা সময়, "আগের ৩০ দিনের চেয়ে +12%" arrow-এর জন্য।
- Cancel করা order sale না; আলাদা গোনা হয়।

## কী ফেরত আসে

```sql
select jsonb_build_object(
  'orders', (select count(*) from sold),
  'revenue', (select coalesce(sum(total), 0) from sold),
  'customers', (select count(distinct phone) from sold),
  ...
  'daily', (
    select coalesce(jsonb_agg(...), '[]')
    from generate_series(p_from, p_to, interval '1 day') as d(day)
    left join (...) x on x.day = d.day::date
  ),
  ...
);
```

- `generate_series` + `left join` **প্রতিটা** দিন দেয়, শূন্য order-এর দিন সহ। এটা ছাড়া chart খালি দিন বাদ দিত।
- `coalesce(..., 0)` / `'[]'`, তাই খালি period-এ null না, শূন্য আসে।
- `count(distinct phone)` customer গোনে, কারণ account নেই।
- আরও আসে: `top` (revenue অনুযায়ী সেরা ৮ product), `zones` (delivery zone অনুযায়ী order), `statuses`, আর `open` (এখন pending / confirmed / shipped, shortcut-এর জন্য)।
- Function `stable` (শুধু পড়ে), আর বাকিগুলোর মতো শুধু `service_role` চালাতে পারে।

## Page-এর দিক

- Chart সাধারণ HTML/CSS bar, কোনো chart library নেই। `niceMax()` উপরের gridline-কে 1, 2, 2.5, 5 বা 10 × power of ten-এ round করে।
- Low stock আর sold out count TypeScript-এ product list থেকে, shop-এর একই `LOW_STOCK = 5` আর `isInStock` helper দিয়ে।
- Data-র অংশ `<Suspense>`-এ মোড়া, pulse করা placeholder সহ, তাই panel-এর frame সাথে সাথে দেখায়।
