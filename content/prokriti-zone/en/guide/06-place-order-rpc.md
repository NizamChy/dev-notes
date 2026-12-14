---
title: "Saving the order atomically: place_order and stock"
summary: "One Postgres function inserts the order, its items and takes stock out. If any weight goes below zero, the whole thing rolls back."
---

## Why an RPC

An order is two inserts (`orders`, then `order_items`) plus a stock update. From the JS client those would be separate HTTP calls: if the second fails, you have an order with no items. A Postgres function runs in **one transaction**, so it is all or nothing.

```ts
// src/app/(shop)/checkout/actions.ts
const { error } = await db.rpc("place_order", { p_order: { ...order, order_no: candidate }, p_items: orderItems });
```

## The function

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

- Items arrive as one JSONB array; `jsonb_array_elements` turns it into rows for a single insert.
- `adjust_stock(order, -1, false)` takes each item's qty off the matching variant's `stock`, without clamping.
- Then it looks for any counted variant that went **below zero**. If found, `raise exception` rolls back the order, the items and the stock change together.
- `set search_path = ''` and fully qualified names (`public.orders`) are the Supabase-recommended hardening for functions.

## Why "go negative, then check"?

Two customers buy the last packet at the same moment. Both pass the friendly check in TypeScript (stock was 1 when they loaded). In the database, the row updates are serialised: the first leaves stock at 0, the second makes it -1 and raises. Only one order is saved. Checking in the same transaction that changes the number is what makes it race-safe.

## adjust_stock: editing inside JSONB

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

- Unpack the array with its position (`with ordinality`), change only the matching variant with `jsonb_set`, and pack it back in the **same order**.
- Variants without a numeric `stock` are left alone, so "not counted" stays not counted.
- `p_sign` = -1 takes stock out, +1 puts it back. `p_clamp` stops it going below 0 (used when reopening a cancelled order).

## Back in TypeScript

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

- `out_of_stock:<slug>:<label>` is parsed to tell the customer exactly which item ran out, and the product cache is refreshed so the shop shows it sold out.
- `23505` is Postgres "unique violation": the random order number already exists. Try again with a new one, up to 4 times.
- If any counted stock changed, `updateTag` so the shop shows the new counts.

## Order numbers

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

Short enough to read over the phone, and the date is in Dhaka time, not the server's UTC. The `en-CA` locale formats as `YYYY-MM-DD`, which is easy to strip.
