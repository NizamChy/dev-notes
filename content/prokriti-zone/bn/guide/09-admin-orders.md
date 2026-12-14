---
title: "Admin order: list, search, status আর stock"
summary: "Status tab সহ page করা list, নিরাপদ search, আর cancel-এ stock ফেরত দেওয়া set_order_status।"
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

- Status, search আর page সব URL-এ (`?status=pending&q=...&page=2`)। Refresh, back button, link share সব কাজ করে, আর page Server Component-ই থাকে।
- `count: "exact"` row-এর সাথে total-ও দেয়, page সংখ্যার জন্য।
- `.range(from, to)` offset paging, ছোট shop-এর admin list-এ চলবে।
- একটা search box `or()` + `ilike` দিয়ে order number, phone আর নামে খোঁজে।

### Character কেন ফেলা

`or()` PostgREST-এর filter syntax-এ string নেয়। Comma নতুন condition শুরু করে, bracket group করে। `a,status.eq.cancelled`-এর মতো search term raw গেলে filter বদলে যেত। `, ( ) % * \`-কে space দিয়ে বদলালে user input plain text-ই থাকে: ছোট একটা **filter injection** পাহারা।

### Tab count

```ts
db.from("orders").select("id", { count: "exact", head: true }),
...ORDER_STATUSES.map((s) => db.from("orders").select("id", { count: "exact", head: true }).eq("status", s)),
```

`head: true` শুধু count দেয়, row না। ছয়টা count `Promise.all`-এ একসাথে চলে।

## Status বদলানো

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

## Stock-এর নিয়ম SQL-এ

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

- **Cancel** → item ফেরত stock-এ (`+1`)।
- Cancel করা order আবার **খুললে** → আবার stock থেকে বের (`-1`), 0-তে clamp, তাই stock negative হয় না।
- অন্য change (pending → shipped) stock ছোঁয় না।
- `for update` order row lock করে। দুজন admin একসাথে click করলে দুজনেই "cancelled না" পড়ে stock দুবার ফেরত দিতে পারে না।
- Function বলে stock বদলাল কিনা, তাই action দরকার হলেই shop cache clear করে আর বলতে পারে "save হয়েছে, stock-ও update হয়েছে"।

কড়া state machine-এর মতো না, এখানে যেকোনো status থেকে যেকোনো status-এ যাওয়া যায়। ছোট shop-এ ভুল click ঠিক করতে হয়; যেটা ঠিক থাকতে হবে সেটা হলো stock-এর নিয়ম, আর সেটা সব দিকে ঠিক থাকে।

## Panel-এর feel

`(panel)/`-এ ছোট UX: `nav-progress.tsx` (click করলেই শুরু হয় এমন পাতলা সোনালি loading bar), `template.tsx` (প্রতিটা page-এ re-mount, তাই fade in), আর `pending-button.tsx` (form submit হচ্ছে এমন সময় button disable)।
