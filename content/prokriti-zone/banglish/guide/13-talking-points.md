---
title: "Interview talking points"
summary: "Interview e project bojhanor point, mukhosto korar script na."
---

> Mukhosto bolo na. Point gulo bujho, nijer bhashay bolo, ar parle code khule dekhao.

## Q1. Ek minute e project

- Bangladesh er jonno Bangla-first organic food shop: 9 category, weight variant shoho 50 product, Cash on Delivery
- Next.js 16 (App Router, Cache Components, server actions), Supabase (Postgres, Auth, Storage), Tailwind v4, Netlify
- Storefront, cart, checkout, order number + phone diye tracking, ar order, product, category, home page ar dashboard shoho admin panel
- Browser kokhono database e jay na: RLS on, policy nai, shob kichu secret key shoho server action diye

## Q2. Order kivabe nirapode hoy

- Cart e shudhu slug, weight ar qty; checkout form shudhu egula pathay
- `placeOrder` catalog theke abar dam hishab kore, delivery charge ney server er zone list theke
- Ekta Postgres function `place_order` ek transaction e order, item insert kore ar stock komay
- Kono counted weight shunner niche gele `out_of_stock:<slug>:<label>` raise, shob rollback; dujon eksathe shesh packet kinle eta i shamlay
- Order number `PZ` + Dhaka date + 4 random digit; unique violation (`23505`) e abar try

## Q3. Caching

- `"use cache"` + `cacheTag("products")` + `cacheLife("max")`: shop page static thake
- Admin edit, stock bodlano order ar cancel `updateTag` call kore, tai change shathe shathe dekhay, kono timer nai
- Shob product er ekta cached list; `getProduct` ar `productsIn` sheta filter kore

## Q4. Admin security

- Supabase Auth password login plus `ADMIN_EMAILS` allowlist; admin na hole shathe shathe sign out
- `proxy.ts` shudhu `/admin/*` e session refresh kore, optimistic layer hishebe
- Protita admin page ar server action er shurute `requireAdmin()`, karon server action public endpoint
- `server-only` import secret-key client ke browser bundle theke dure rakhe

## Q5. Ichchhe kore database e kora kaj

- Check (phone regex, length, qty 1-50) TypeScript check er pichone shesh pahara
- Stock protita variant er JSONB te; `adjust_stock` `jsonb_set` diye edit kore, order thik rakhe
- `set_order_status`: cancel e stock ferot, reopen e abar ber (clamp), `for update` lock
- `dashboard_stats`: jogfol, `generate_series` diye daily series, Dhaka r din, ager period er sathe tulona

## Q6. Erpor ki korbo

- Online payment (bKash / SSLCommerz) ar courier API (README list e already ache)
- Checkout ar tracking e rate limiting (egula public form)
- SQL function ar checkout action er test
- Repeat buyer order history chaile customer account
