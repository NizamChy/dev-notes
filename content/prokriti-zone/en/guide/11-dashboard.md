---
title: "Dashboard numbers computed in SQL"
summary: "One dashboard_stats function returns sales, orders, a daily chart, best sellers and zones, in Dhaka calendar days."
---

## Why in the database

The naive way is to load every order into Node and add them up. That gets slower with every order. Instead one SQL function does the sums and returns a single JSON object.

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

Ranges: today, 7, 30 (default) and 90 days, picked from `?range=` in the URL.

## Days in Dhaka time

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

- `created_at` is a `timestamptz` (stored in UTC). "Today" for the shop means a Dhaka day (UTC+6). `at time zone 'Asia/Dhaka'` turns the local midnight into the right UTC instant.
- `>= t0 and < t1` (half-open range) avoids counting midnight twice.
- `prev` is the same-length period just before, for the "+12% vs the previous 30 days" arrow.
- Cancelled orders are not sales; they are counted separately.

## What comes back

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

- `generate_series` + `left join` gives **every** day, including days with zero orders. Without it the chart would skip empty days.
- `coalesce(..., 0)` / `'[]'` so an empty period returns zeros, not nulls.
- `count(distinct phone)` counts customers, since there are no accounts.
- Also returned: `top` (best 8 products by revenue), `zones` (orders per delivery zone), `statuses`, and `open` (pending / confirmed / shipped right now, for the shortcuts).
- The function is `stable` (reads only) and, like the others, executable only by `service_role`.

## The page side

- The chart is plain HTML/CSS bars, no chart library. `niceMax()` rounds the top gridline to 1, 2, 2.5, 5 or 10 × a power of ten.
- Low-stock and sold-out counts are computed in TypeScript from the product list with the same `LOW_STOCK = 5` and `isInStock` helpers the shop uses.
- The data part is wrapped in `<Suspense>` with a pulsing placeholder, so the panel frame shows at once.
