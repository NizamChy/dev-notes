---
title: "Postgres e data model"
summary: "orders, order_items, products, categories, slides. Database e check, variant JSONB te, ar policy chara RLS."
---

Shob table `supabase/migrations/` er SQL file theke toiri, `npx supabase@latest db push --remote` diye apply hoy.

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

- Taka `integer` e. Ei shop e poisha nai, tai float nai, rounding bug o nai.
- Phone check ar TypeScript er `BD_PHONE` eki regex. Server age check kore sundor message er jonno; database holo shesh pahara.
- `order_no` `unique`. Etar jonnoi checkout er retry kaj kore (section 6).
- Status `enum`: `'shiped'` er moto typo save hobe na.

## Order item holo snapshot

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

`products` e kono foreign key nai. Item order er shomoy er naam, weight ar dam nijer kache rakhe. Tai admin dam bodlale ba product **delete** korleo purono order e ashol ja bikri hoyechilo tai dekhay.

## Products: variant JSONB te

```sql
-- supabase/migrations/20261130000000_products.sql
-- [{ "label": "250g", "price": 400, "salePrice": 350 }]
variants jsonb not null check (jsonb_typeof(variants) = 'array' and jsonb_array_length(variants) between 1 and 10),
```

Ek product e 1 theke 10 ta weight. Egula shob shomoy product er sathe pora hoy, alada query kora hoy na, tai alada `variants` table er cheye ekta JSONB column shohoj. Pore stock o protita variant er bhitore gelo: `{ "label": "250g", "price": 400, "stock": 12 }`. `stock` key na thakle mane "gona hoy na, shob shomoy available".

## Category, slide, gallery

```sql
-- supabase/migrations/20261202000000_admin_catalog.sql
alter table public.products
  add constraint products_category_fkey foreign key (category) references public.categories (slug);
...
add column gallery text[] not null default '{}' check (cardinality(gallery) <= 5),
add column deal boolean not null default false;
```

- Foreign key er jonno **product ache emon category delete kora jay na**. Admin action Postgres error `23503` dhore Bangla message dekhay.
- `slides` e hero slider; `deal` diye "আজকের অফার" er product mark kora hoy.
- `touch_updated_at()` trigger protita update e `updated_at` set kore.

## Policy chara RLS

```sql
alter table public.orders enable row level security;
```

Kothao `create policy` nai. RLS on ar policy shunno hole anon ar authenticated role kichui dekhe na. Shudhu `service_role` (secret key) RLS bypass kore. RPC function gulo o `revoke execute ... from public, anon, authenticated` kore, shudhu `service_role` ke grant dey.
