---
title: "Project ta ki, ar request kivabe chole"
summary: "Bangla-first organic food shop, Cash on Delivery. Stack, folder, ar database er sathe ke kotha bole."
---

Prokriti Zone (প্রকৃতি জোন) ekta organic food er online shop: seed, superfood powder, moshla, shak powder, badam, herbal cha ar traditional nasta. Puro storefront Bangla te, payment **Cash on Delivery (COD)**, ar `/admin` e ekta admin panel ache.

- Live: https://prokriti-zone.netlify.app
- Stack: Next.js 16 (App Router, Cache Components, server actions), TypeScript, Tailwind CSS v4, Supabase (Postgres, Auth, Storage), Netlify
- Catalog: 9 ta category, 50 ta product, protitar weight variant (`250g`, `500g` ...) ar optional sale price

## Mul idea: browser kokhono Supabase e jay na

```text
Browser ──form submit──► Server action (placeOrder, trackOrder, saveProduct ...)
                              │  validate, abar dam hishab, admin check
                              ▼
                        serviceClient()  (secret key, shudhu server e)
                              │
                              ▼
                        Supabase Postgres  (RLS on, kono policy nai)
```

- Protita table e row-level security **on, kintu kono policy nai**. Tai public (anon) key diye kichui pora ba lekha jay na.
- Shob read/write hoy server code theke, jar kache `SUPABASE_SECRET_KEY` ache.
- Hate lekha kono REST API nai. Form shorashori **server action** call kore (`useActionState`).

Keno emon? Choto shop e customer er database e jawar dorkar nai. Shob kichu server e rakhle validate korar jayga ekta, ar bhul RLS policy lekhar risk o nai.

## Folder

```text
src/app/(shop)/        storefront: home, shop, category, product, cart, checkout, track-order, policy
src/app/admin/         login, (panel)/ orders, products, categories, home page, dashboard
src/app/admin/*.ts     admin server action (actions.ts, product-actions.ts, content-actions.ts)
src/components/        cart provider, cart drawer, product card, hero slider, deal section ...
src/lib/catalog.ts     type, dam/stock helper, seed catalog
src/lib/products.ts    cached loader ("use cache")
src/lib/orders.ts      order status label, phone normalise
src/lib/supabase/      serviceClient (secret key) ar sessionClient (cookie)
src/proxy.ts           /admin route e admin session fresh rakhe
supabase/migrations/   table, RPC function, storage bucket, seed
```

`(shop)` holo **route group**: bracket er jonno URL e ashe na, kintu shob shop page ekta layout share kore (header, cart drawer, footer). Admin er nijer alada layout.

## Database chara o chole

```ts
// src/lib/products.ts
if (!process.env.SUPABASE_SECRET_KEY) return seedProducts;
```

Supabase key na thakle shop `catalog.ts` er seed catalog diye chole; shudhu order save hoy na. Prothom clone ar demo te kajer.
