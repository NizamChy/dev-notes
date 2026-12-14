---
title: "SQL e hishab kora dashboard"
summary: "Ekta dashboard_stats function sales, order, daily chart, best seller ar zone dey, Dhaka r calendar din e."
---

## Database e keno

Shohoj upay holo shob order Node e ene jog kora. Protita notun order e eta aro dhire hoy. Tar bodole ekta SQL function jog kore ar ekta JSON object return kore.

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

Range: aj, 7, 30 (default) ar 90 din, URL er `?range=` theke.

## Dhaka time e din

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

- `created_at` `timestamptz` (UTC te store). Shop er "aj" mane Dhaka r din (UTC+6). `at time zone 'Asia/Dhaka'` local midnight ke thik UTC muhurte bodlay.
- `>= t0 and < t1` (half-open range) midnight dui bar gona atkay.
- `prev` holo thik ager shoman lombar shomoy, "ager 30 din er cheye +12%" arrow er jonno.
- Cancel kora order sale na; alada gona hoy.

## Ki ferot ashe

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

- `generate_series` + `left join` **protita** din dey, shunno order er din shoho. Eta chara chart khali din bad dito.
- `coalesce(..., 0)` / `'[]'`, tai khali period e null na, shunno ashe.
- `count(distinct phone)` customer gone, karon account nai.
- Aro ashe: `top` (revenue onujayi sera 8 product), `zones` (delivery zone onujayi order), `statuses`, ar `open` (ekhon pending / confirmed / shipped, shortcut er jonno).
- Function `stable` (shudhu pore), ar baki gulor moto shudhu `service_role` chalate pare.

## Page er dik

- Chart shadharon HTML/CSS bar, kono chart library nai. `niceMax()` uporer gridline ke 1, 2, 2.5, 5 ba 10 × power of ten e round kore.
- Low stock ar sold out count TypeScript e product list theke, shop er eki `LOW_STOCK = 5` ar `isInStock` helper diye.
- Data er ongsho `<Suspense>` e mora, pulse kora placeholder shoho, tai panel er frame shathe shathe dekhay.
