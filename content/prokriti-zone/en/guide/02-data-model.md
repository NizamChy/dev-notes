---
title: "Data model in Postgres"
summary: "orders, order_items, products, categories, slides. Checks in the database, variants as JSONB, and RLS with no policies."
---

All tables are created by SQL files in `supabase/migrations/`, applied with `npx supabase@latest db push --remote`.

## Orders

```sql
-- supabase/migrations/20261129000000_orders.sql
create type public.order_status as enum ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled');

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique,
  customer_name text not null check (char_length(customer_name) between 2 and 120),
  phone text not null check (phone ~ '^01[3-9][0-9]{8}$'),
  ...
  delivery_charge integer not null check (delivery_charge >= 0),
  subtotal integer not null check (subtotal >= 0),
  total integer not null check (total >= 0),
  status public.order_status not null default 'pending',
  ...
);
```

- Money is an `integer` of taka. No paisa in this shop, so no floats and no rounding bugs.
- The phone check is the same regex as in TypeScript (`BD_PHONE`). The server checks first for a nice message; the database is the last guard.
- `order_no` is `unique`. That is what makes the retry in the checkout work (section 6).
- `enum` for status: a typo like `'shiped'` can't be saved.

## Order items are a snapshot

```sql
create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  product_slug text not null,
  product_name text not null,
  variant_label text not null,
  unit_price integer not null check (unit_price >= 0),
  qty integer not null check (qty between 1 and 50),
  line_total integer not null check (line_total >= 0)
);
```

No foreign key to `products`. The item stores its own name, weight and price at the time of the order. So an admin can change a price or **delete** a product and old orders still show what was really sold.

## Products: variants in JSONB

```sql
-- supabase/migrations/20261130000000_products.sql
-- [{ "label": "250g", "price": 400, "salePrice": 350 }]
variants jsonb not null check (jsonb_typeof(variants) = 'array' and jsonb_array_length(variants) between 1 and 10),
```

A product has 1 to 10 weights. They are always read with the product and never queried alone, so one JSONB column is simpler than a `variants` table. Later, stock went inside each variant too: `{ "label": "250g", "price": 400, "stock": 12 }`. No `stock` key means "not counted, always available".

## Categories, slides, gallery

```sql
-- supabase/migrations/20261202000000_admin_catalog.sql
alter table public.products
  add constraint products_category_fkey foreign key (category) references public.categories (slug);
...
add column gallery text[] not null default '{}' check (cardinality(gallery) <= 5),
add column deal boolean not null default false;
```

- The foreign key means a category **with products can't be deleted**. The admin action catches Postgres error `23503` and shows a Bangla message.
- `slides` holds the hero slider; `deal` marks products for "আজকের অফার" (today's offer).
- A `touch_updated_at()` trigger sets `updated_at` on every update.

## RLS with no policies

```sql
alter table public.orders enable row level security;
```

No `create policy` anywhere. With RLS on and zero policies, the anon and authenticated roles see nothing. Only the `service_role` (the secret key) bypasses RLS. The RPC functions also `revoke execute ... from public, anon, authenticated` and grant it only to `service_role`.
