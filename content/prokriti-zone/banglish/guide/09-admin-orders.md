---
title: "Admin order: list, search, status ar stock"
summary: "Status tab shoho page kora list, nirapod search, ar cancel e stock ferot deya set_order_status."
---

## List

```ts
// src/app/admin/(panel)/page.tsx
const PAGE_SIZE = 30;
...
let list = db.from("orders").select("*", { count: "exact" }).order("created_at", { ascending: false });
if (status) list = list.eq("status", status);
// Strip characters that have meaning inside a PostgREST or() filter.
const term = q.replace(/[,()%*\\]/g, " ").trim();
if (term) list = list.or(`order_no.ilike.%${term}%,phone.ilike.%${term}%,customer_name.ilike.%${term}%`);
list = list.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
```

- Status, search ar page shob URL e (`?status=pending&q=...&page=2`). Refresh, back button, link share shob kaj kore, ar page Server Component i thake.
- `count: "exact"` row er sathe total o dey, page shonkha er jonno.
- `.range(from, to)` offset paging, choto shop er admin list e cholbe.
- Ekta search box `or()` + `ilike` diye order number, phone ar naam e khoje.

### Character keno fela

`or()` PostgREST er filter syntax e string ney. Comma notun condition shuru kore, bracket group kore. `a,status.eq.cancelled` er moto search term raw gele filter bodle jeto. `, ( ) % * \` ke space diye bodlale user input plain text i thake: choto ekta **filter injection** pahara.

### Tab count

```ts
db.from("orders").select("id", { count: "exact", head: true }),
...ORDER_STATUSES.map((s) => db.from("orders").select("id", { count: "exact", head: true }).eq("status", s)),
```

`head: true` shudhu count dey, row na. Choy ta count `Promise.all` e eksathe chole.

## Status bodlano

```ts
// src/app/admin/actions.ts
export async function updateOrder(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  ...
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { error: "অর্ডার পাওয়া যায়নি।" };
  if (!isOrderStatus(status)) return { error: "স্ট্যাটাস সঠিক নয়।" };
  const { data: stockChanged, error } = await serviceClient().rpc("set_order_status", {
    p_id: id, p_status: status, p_note: adminNote,
  });
  ...
  if (stockChanged) updateTag(PRODUCTS_TAG);
  revalidatePath("/admin", "layout");
```

## Stock er niyom SQL e

```sql
-- supabase/migrations/20261202000000_admin_catalog.sql
select status into v_old from public.orders where id = p_id for update;
...
update public.orders set status = p_status, admin_note = nullif(p_note, '') where id = p_id;

if v_old <> 'cancelled' and p_status = 'cancelled' then
  v_changed := public.adjust_stock(p_id, 1, false);
elsif v_old = 'cancelled' and p_status <> 'cancelled' then
  v_changed := public.adjust_stock(p_id, -1, true);
end if;
return v_changed;
```

- **Cancel** → item ferot stock e (`+1`).
- Cancel kora order abar **khulle** → abar stock theke ber (`-1`), 0 e clamp, tai stock negative hoy na.
- Onno change (pending → shipped) stock chhuy na.
- `for update` order row lock kore. Dujon admin ek shathe click korle duijonei "cancelled na" pore stock dui bar ferot dite pare na.
- Function bole stock bodlalo kina, tai action dorkar holei shop cache clear kore ar bolte pare "save hoyeche, stock o update hoyeche".

Kothor state machine er moto na, ekhane je kono status theke je kono status e jaoa jay. Choto shop e bhul click thik korte hoy; je jinish ta thik thakte hobe ta holo stock er niyom, ar ta shob dike thik thake.

## Panel er feel

`(panel)/` e choto UX: `nav-progress.tsx` (click korlei shuru hoy emon patla sonali loading bar), `template.tsx` (protita page e re-mount, tai fade in), ar `pending-button.tsx` (form submit hocche emon shomoy button disable).
