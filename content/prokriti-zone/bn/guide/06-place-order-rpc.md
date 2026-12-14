---
title: "Atomic ভাবে order save: place_order আর stock"
summary: "একটা Postgres function order, item insert করে আর stock কমায়। কোনো weight শূন্যের নিচে গেলে পুরোটা rollback।"
---

## RPC কেন

একটা order মানে দুটো insert (`orders`, তারপর `order_items`) plus stock update। JS client থেকে এগুলো আলাদা HTTP call: দ্বিতীয়টা fail করলে item ছাড়া order থেকে যায়। Postgres function **এক transaction**-এ চলে, তাই হয় সব, নয় কিছুই না।

```ts
// src/app/(shop)/checkout/actions.ts
const { error } = await db.rpc("place_order", { p_order: { ...order, order_no: candidate }, p_items: orderItems });
```

## Function-টা

```sql
-- supabase/migrations/20261202000000_admin_catalog.sql
create or replace function public.place_order(p_order jsonb, p_items jsonb)
...
  insert into public.orders (...) values (...) returning orders.id, orders.order_no into v_id, v_no;

  insert into public.order_items (order_id, product_slug, product_name, variant_label, unit_price, qty, line_total)
  select v_id, i->>'product_slug', ... from jsonb_array_elements(p_items) as i;

  perform public.adjust_stock(v_id, -1, false);

  select p.slug, v->>'label' as label into v_short
  from public.products p, jsonb_array_elements(p.variants) v
  where p.slug in (select product_slug from public.order_items where order_id = v_id)
    and jsonb_typeof(v->'stock') = 'number' and (v->>'stock')::int < 0
  limit 1;
  if found then
    raise exception 'out_of_stock:%:%', v_short.slug, v_short.label;
  end if;
```

- Item-গুলো একটা JSONB array হয়ে আসে; `jsonb_array_elements` তাকে row বানায়, এক insert-এ সব।
- `adjust_stock(order, -1, false)` প্রতিটা item-এর qty মিলে যাওয়া variant-এর `stock` থেকে কমায়, clamp ছাড়া।
- তারপর দেখে কোনো counted variant **শূন্যের নিচে** গেল কিনা। গেলে `raise exception` order, item আর stock change একসাথে rollback করে।
- `set search_path = ''` আর পুরো নাম (`public.orders`) হলো function-এর জন্য Supabase-এর recommended hardening।

## "আগে negative, পরে check" কেন?

দুজন customer একসাথে শেষ packet কিনছে। দুজনেই TypeScript-এর ভদ্র check পার হয় (load-এর সময় stock ছিল 1)। Database-এ row update একটা একটা করে হয়: প্রথমটা stock 0 করে, দ্বিতীয়টা -1 করে আর raise করে। Order save হয় শুধু একটা। যে transaction number বদলায়, সেই transaction-এই check করাই race-safe করার চাবি।

## adjust_stock: JSONB-এর ভেতরে edit

```sql
update public.products p
set variants = (
  select jsonb_agg(
    case
      when v->>'label' = it.variant_label and jsonb_typeof(v->'stock') = 'number' then
        jsonb_set(v, '{stock}', to_jsonb(
          case when p_clamp then greatest(0, (v->>'stock')::int + p_sign * it.qty)
               else (v->>'stock')::int + p_sign * it.qty end))
      else v
    end
    order by ord)
  from jsonb_array_elements(p.variants) with ordinality as t(v, ord)
)
```

- Array-কে position সহ খোলো (`with ordinality`), `jsonb_set` দিয়ে শুধু মেলানো variant বদলাও, আর **একই order-এ** আবার বাঁধো।
- Numeric `stock` ছাড়া variant ছোঁয় না, তাই "গোনা হয় না" সেটা "গোনা হয় না"-ই থাকে।
- `p_sign` = -1 stock কমায়, +1 ফেরত দেয়। `p_clamp` 0-এর নিচে যেতে দেয় না (cancel করা order আবার খুললে use হয়)।

## আবার TypeScript-এ

```ts
// src/app/(shop)/checkout/actions.ts
for (let attempt = 0; attempt < 4 && !orderNo; attempt++) {
  const candidate = newOrderNo();
  const { error } = await db.rpc("place_order", { ... });
  if (!error) orderNo = candidate;
  else if (error.message.startsWith("out_of_stock:")) {
    const [, slug, label] = error.message.split(":");
    ...
    updateTag(PRODUCTS_TAG);
    return fail(`দুঃখিত, ${soldOut} (${label}) এইমাত্র স্টক শেষ হয়ে গেছে। ...`);
  } else if (error.code !== "23505") {
    console.error("[order] save failed", error);
    return fail("অর্ডার সেভ করা যায়নি। ...");
  }
}
if (counted) updateTag(PRODUCTS_TAG);
```

- `out_of_stock:<slug>:<label>` parse করে customer-কে ঠিক কোন item শেষ তা বলা হয়, আর product cache refresh, যাতে shop-এ sold out দেখায়।
- `23505` হলো Postgres "unique violation": random order number আগে থেকেই আছে। নতুন number দিয়ে আবার, ৪ বার পর্যন্ত।
- কোনো counted stock বদলালে `updateTag`, যাতে shop নতুন count দেখায়।

## Order number

```ts
/** PZ + yymmdd (Dhaka) + 4 random digits, e.g. PZ2611294821. */
function newOrderNo() {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "2-digit", month: "2-digit", day: "2-digit" })
    .format(new Date())
    .replace(/-/g, "");
  const rand = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
  return `PZ${ymd}${rand}`;
}
```

Phone-এ পড়ে শোনানো যায় এমন ছোট, আর date ঢাকার time-এ, server-এর UTC-তে না। `en-CA` locale `YYYY-MM-DD` format দেয়, dash ফেলা সহজ।
