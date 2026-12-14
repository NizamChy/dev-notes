---
title: "What NoTension is, and how the repo is laid out"
summary: "One site for six kinds of service, a Next.js frontend and a Hono API in one Turborepo monorepo, plus a shared package both sides build against."
---

NoTension is a multi-service marketplace for Bangladesh. One customer, one login, one location, and from there:

| Module | Route | What it does |
| --- | --- | --- |
| Grocery | `/grocery` | Nearby grocery stores, items, cart, checkout, orders |
| Medicine | `/medicine` | Same flow for pharmacies |
| Food | `/food` | Restaurants by category, menus with variations and add-ons |
| Fashion & Lifestyle | `/fashion-lifestyle` | Catalogue, filters, wishlist, size/colour, orders |
| Medical services | `/medical-services` | Doctors by department, centres, serial booking |
| All Care Services | `/all-care-services` | Local providers (repairs, tutoring, events ...) |
| Admin | `/admin` | Staff panel with role-based access |

Content is filtered by the customer's **district** (Dhaka, Chittagong ...), and stores are sorted by distance.

## The monorepo

```text
apps/
  web/                 Next.js 16 frontend (App Router, React 19, Tailwind 4)
    src/app/           routes, one folder per module
    src/lib/api/       typed API client: requests + Zod validation + query keys
    src/hooks/         TanStack Query hooks per module
    src/stores/        Zustand stores (cart, session, favourites, wishlist ...)
    src/demo/          demo mode: axios adapter + sample data
  api/                 Hono + Zod + Drizzle on Postgres/PostGIS
packages/
  shared/              Zod contracts, pricing rules, slugs (used by both apps)
turbo.json             task pipeline
```

- **npm workspaces + Turborepo**: `npm run build` / `lint` / `typecheck` / `test` run in every workspace and are cached.
- **TypeScript only**: the web app has `allowJs: false` and lint rejects new `.js` files under `src`.
- `@notension/shared` is shipped as TypeScript source. The web app lists it in `transpilePackages`, so Next compiles it.

## A bit of history

The frontend existed first and talked to several older backends (one URL per service: `NEXT_PUBLIC_GROCERY_URL`, `NEXT_PUBLIC_FOOD_URL` ...). It used Redux. The project was then modernised step by step:

1. Redux → Zustand (cart, session, favourites), with a migration for data already saved in the browser.
2. Ad-hoc fetching → a typed API client + TanStack Query.
3. A new API (`apps/api`) that answers **the same paths with the same response shapes** as the old backends, module by module.

That third point explains many choices you will see: legacy field names like `shop_name`, `paymet_method` and `min_purchage_amount` (typos included), 24-char hex ids, and URL paths like `/client-app-api/v1/grocery/...`. The new API copies the old contract so the components did not need to change.
