---
title: "Project টা কী, আর request কীভাবে চলে"
summary: "Bangla-first organic food shop, Cash on Delivery। Stack, folder, আর database-এর সাথে কে কথা বলে।"
---

Prokriti Zone (প্রকৃতি জোন) একটা organic food-এর online shop: seed, superfood powder, মসলা, শাক powder, বাদাম, herbal চা আর traditional নাস্তা। পুরো storefront বাংলায়, payment **Cash on Delivery (COD)**, আর `/admin`-এ একটা admin panel আছে।

- Live: https://prokriti-zone.netlify.app
- Stack: Next.js 16 (App Router, Cache Components, server actions), TypeScript, Tailwind CSS v4, Supabase (Postgres, Auth, Storage), Netlify
- Catalog: ৯টা category, ৫০টা product, প্রতিটার weight variant (`250g`, `500g` ...) আর optional sale price

## মূল idea: browser কখনো Supabase-এ যায় না

```text
Browser ──form submit──► Server action (placeOrder, trackOrder, saveProduct ...)
                              │  validate, আবার দাম হিসাব, admin check
                              ▼
                        serviceClient()  (secret key, শুধু server-এ)
                              │
                              ▼
                        Supabase Postgres  (RLS on, কোনো policy নেই)
```

- প্রতিটা table-এ row-level security **on, কিন্তু কোনো policy নেই**। তাই public (anon) key দিয়ে কিছুই পড়া বা লেখা যায় না।
- সব read/write হয় server code থেকে, যার কাছে `SUPABASE_SECRET_KEY` আছে।
- হাতে লেখা কোনো REST API নেই। Form সরাসরি **server action** call করে (`useActionState`)।

কেন এমন? ছোট shop-এ customer-এর database-এ যাওয়ার দরকার নেই। সব server-এ রাখলে validate করার জায়গা একটা, আর ভুল RLS policy লেখার risk-ও নেই।

## Folder

```text
src/app/(shop)/        storefront: home, shop, category, product, cart, checkout, track-order, policy
src/app/admin/         login, (panel)/ orders, products, categories, home page, dashboard
src/app/admin/*.ts     admin server action (actions.ts, product-actions.ts, content-actions.ts)
src/components/        cart provider, cart drawer, product card, hero slider, deal section ...
src/lib/catalog.ts     type, দাম/stock helper, seed catalog
src/lib/products.ts    cached loader ("use cache")
src/lib/orders.ts      order status label, phone normalise
src/lib/supabase/      serviceClient (secret key) আর sessionClient (cookie)
src/proxy.ts           /admin route-এ admin session fresh রাখে
supabase/migrations/   table, RPC function, storage bucket, seed
```

`(shop)` হলো **route group**: bracket-এর জন্য URL-এ আসে না, কিন্তু সব shop page একটা layout share করে (header, cart drawer, footer)। Admin-এর নিজের আলাদা layout।

## Database ছাড়াও চলে

```ts
// src/lib/products.ts
if (!process.env.SUPABASE_SECRET_KEY) return seedProducts;
```

Supabase key না থাকলে shop `catalog.ts`-এর seed catalog দিয়ে চলে; শুধু order save হয় না। প্রথম clone আর demo-তে কাজের।
