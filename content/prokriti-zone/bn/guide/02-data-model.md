---
title: "Postgres-এ data model"
summary: "orders, order_items, products, categories, slides। Database-এ check, variant JSONB-তে, আর policy ছাড়া RLS।"
---

সব table `supabase/migrations/`-এর SQL file থেকে তৈরি, `npx supabase@latest db push --remote` দিয়ে apply হয়।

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

- টাকা `integer`-এ। এই shop-এ পয়সা নেই, তাই float নেই, rounding bug-ও নেই।
- Phone check আর TypeScript-এর `BD_PHONE` একই regex। Server আগে check করে সুন্দর message-এর জন্য; database হলো শেষ পাহারা।
- `order_no` `unique`। এর জন্যই checkout-এর retry কাজ করে (section 6)।
- Status `enum`: `'shiped'`-এর মতো typo save হবে না।

## Order item হলো snapshot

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

`products`-এ কোনো foreign key নেই। Item order-এর সময়ের নাম, weight আর দাম নিজের কাছে রাখে। তাই admin দাম বদলালে বা product **delete** করলেও পুরনো order-এ আসলে যা বিক্রি হয়েছিল তাই দেখায়।

## Products: variant JSONB-তে

```sql
-- supabase/migrations/20261130000000_products.sql
-- [{ "label": "250g", "price": 400, "salePrice": 350 }]
variants jsonb not null check (jsonb_typeof(variants) = 'array' and jsonb_array_length(variants) between 1 and 10),
```

এক product-এ ১ থেকে ১০টা weight। এগুলো সবসময় product-এর সাথে পড়া হয়, আলাদা query করা হয় না, তাই আলাদা `variants` table-এর চেয়ে একটা JSONB column সহজ। পরে stock-ও প্রতিটা variant-এর ভেতরে গেল: `{ "label": "250g", "price": 400, "stock": 12 }`। `stock` key না থাকলে মানে "গোনা হয় না, সবসময় available"।

## Category, slide, gallery

```sql
-- supabase/migrations/20261202000000_admin_catalog.sql
alter table public.products
  add constraint products_category_fkey foreign key (category) references public.categories (slug);
...
add column gallery text[] not null default '{}' check (cardinality(gallery) <= 5),
add column deal boolean not null default false;
```

- Foreign key-এর জন্য **product আছে এমন category delete করা যায় না**। Admin action Postgres error `23503` ধরে বাংলা message দেখায়।
- `slides`-এ hero slider; `deal` দিয়ে "আজকের অফার"-এর product mark করা হয়।
- `touch_updated_at()` trigger প্রতিটা update-এ `updated_at` set করে।

## Policy ছাড়া RLS

```sql
alter table public.orders enable row level security;
```

কোথাও `create policy` নেই। RLS on আর policy শূন্য হলে anon আর authenticated role কিছুই দেখে না। শুধু `service_role` (secret key) RLS bypass করে। RPC function-গুলোও `revoke execute ... from public, anon, authenticated` করে, শুধু `service_role`-কে grant দেয়।
