---
title: "What a viva might ask"
summary: "16 likely questions and the key points of the answers. Practise them in the flashcards."
---

| Question | Key points of the answer |
| --- | --- |
| Why does the browser never call Supabase? | RLS on with no policies, so the public key can do nothing; all access via server actions with the secret key; one place to validate |
| Why re-price on the server? | Hidden inputs and localStorage can be edited; prices and delivery charges come from the catalog and `site.ts` |
| Why a Postgres function for orders? | Order + items + stock in one transaction; all or nothing, no order without items |
| How are two buyers of the last packet handled? | Stock is decremented inside `place_order`; if it goes below zero it raises and rolls back; row updates are serialised |
| Why store stock inside the variant JSON? | Stock is per weight; variants are always read with the product; no `stock` key = not counted |
| What does `23505` mean in the checkout? | Unique violation on `order_no`; generate a new number and retry, up to 4 times |
| Why does `order_items` have no FK to products? | It is a snapshot of name, weight and price; products can change or be deleted and old orders stay correct |
| How does tracking avoid leaking data? | Order number + phone in one query; same message for "no order" and "wrong phone"; only safe columns selected |
| What does `"use cache"` + `cacheLife("max")` + `updateTag` do? | Cache forever under a tag; clear the tag on admin edits or stock changes; no time-based revalidation |
| proxy.ts vs requireAdmin? | Proxy refreshes cookies and redirects early on `/admin/*`; `requireAdmin` really checks JWT + allowlist in every page and action |
| Why `import "server-only"`? | Build error if a client component imports it, so the secret key can't reach the browser |
| Why strip `, ( ) % *` from the admin search? | `or()` uses PostgREST filter syntax; raw input could add conditions (filter injection) |
| What happens to stock when an order is cancelled? | `set_order_status` adds it back; reopening takes it out again, clamped at 0; `for update` lock prevents double counting |
| Why compute the dashboard in SQL? | Avoid loading every order into Node; one JSON result; `generate_series` fills empty days |
| Why `at time zone 'Asia/Dhaka'`? | `created_at` is UTC; the shop's "today" is a Dhaka day (UTC+6) |
| Why shrink photos in the browser? | Phone photos are big; 1200 px WEBP uploads fast on mobile data; the server still checks type and 5 MB |
