---
title: "Admin orders: list, search, status and stock"
summary: "Paged list with status tabs and a safe search, and set_order_status that puts stock back on cancel."
---

## The list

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

- Status, search and page all live in the URL (`?status=pending&q=...&page=2`). Refresh, back button and sharing a link all work, and the page stays a Server Component.
- `count: "exact"` returns the total along with the rows, for the page count.
- `.range(from, to)` is offset paging, fine for an admin list of a small shop.
- One search box looks in order number, phone and name with `or()` + `ilike`.

### Why strip characters

`or()` takes a string in PostgREST's filter syntax. A comma starts a new condition and brackets group them. If a search term like `a,status.eq.cancelled` went in raw, it would change the filter. Replacing `, ( ) % * \` with spaces keeps user input as plain text: a small **filter injection** guard.

### Tab counts

```ts
db.from("orders").select("id", { count: "exact", head: true }),
...ORDER_STATUSES.map((s) => db.from("orders").select("id", { count: "exact", head: true }).eq("status", s)),
```

`head: true` returns only the count, no rows. The six counts run in parallel with `Promise.all`.

## Changing status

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

## The stock rule lives in SQL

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

- **Cancel** → put the items back (`+1`).
- **Reopen** a cancelled order → take them out again (`-1`), clamped at 0 so stock never goes negative.
- Any other change (pending → shipped) doesn't touch stock.
- `for update` locks the order row. Two admins clicking at once can't both read "not cancelled" and put the stock back twice.
- The function returns whether stock changed, so the action only clears the shop cache when needed and can say "saved, stock updated too".

Unlike a strict state machine, any status can be set from any status here. A small shop sometimes needs to fix a wrong click; the stock rule is what has to stay correct, and it does in every direction.

## Feel of the panel

Small UX pieces in `(panel)/`: `nav-progress.tsx` (a thin gold loading bar that starts on click), `template.tsx` (re-mounts on each page so it fades in), and `pending-button.tsx` (disables a button while its form is submitting).
