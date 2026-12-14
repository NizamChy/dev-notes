---
title: "Atomic vabe order save: place_order ar stock"
summary: "Ekta Postgres function order, item insert kore ar stock komay. Kono weight shunner niche gele puro jinish rollback."
---

## RPC keno

Ekta order mane duita insert (`orders`, tarpor `order_items`) plus stock update. JS client theke egula alada HTTP call: ditiyo ta fail korle item chara order theke jay. Postgres function **ek transaction** e chole, tai hoy shob, na hoy kichui na.

```ts
// src/app/(shop)/checkout/actions.ts
const { error } = await db.rpc("place_order", { p_order: { ...order, order_no: candidate }, p_items: orderItems });
```

## Function ta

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

- Item gulo ekta JSONB array hoye ashe; `jsonb_array_elements` take row banay, ek insert e shob.
- `adjust_stock(order, -1, false)` protita item er qty mile jawa variant er `stock` theke komay, clamp chara.
- Tarpor dekhe kono counted variant **shunner niche** gelo kina. Gele `raise exception` order, item ar stock change eksathe rollback kore.
- `set search_path = ''` ar puro naam (`public.orders`) holo function er jonno Supabase er recommended hardening.

## "Age negative, pore check" keno?

Dujon customer ek shathe shesh packet kinche. Duijonei TypeScript er bhodro check paar hoy (load er shomoy stock chilo 1). Database e row update ekta ekta kore hoy: prothom ta stock 0 kore, ditiyo ta -1 kore ar raise kore. Order save hoy shudhu ekta. Je transaction number bodlay, shei transaction ei check korai race-safe korar chabi.

## adjust_stock: JSONB er bhitore edit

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

- Array ke position shoho khulo (`with ordinality`), `jsonb_set` diye shudhu milano variant bodlao, ar **eki order e** abar bandho.
- Numeric `stock` chara variant chhuye na, tai "gona hoy na" ta "gona hoy na" i thake.
- `p_sign` = -1 stock komay, +1 ferot dey. `p_clamp` 0 er niche jete dey na (cancel kora order abar khulle use hoy).

## Abar TypeScript e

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

- `out_of_stock:<slug>:<label>` parse kore customer ke thik kon item shesh ta bola hoy, ar product cache refresh, jate shop e sold out dekhay.
- `23505` holo Postgres "unique violation": random order number age thekei ache. Notun number diye abar, 4 bar porjonto.
- Kono counted stock bodlale `updateTag`, jate shop notun count dekhay.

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

Phone e pore shonano jay emon choto, ar date Dhaka time e, server er UTC te na. `en-CA` locale `YYYY-MM-DD` format dey, dash fela shohoj.
