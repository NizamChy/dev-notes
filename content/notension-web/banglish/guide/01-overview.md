---
title: "NoTension ki, ar repo ta kivabe shajano"
summary: "Chhoy rokom service er ekta site, ekta Turborepo monorepo te Next.js frontend ar Hono API, ar ekta shared package jeta duijonei use kore."
---

NoTension Bangladesh er jonno ekta multi-service marketplace. Ekjon customer, ekta login, ekta location, ar sekhan theke:

| Module | Route | Ki kore |
| --- | --- | --- |
| Grocery | `/grocery` | Kacher grocery store, item, cart, checkout, order |
| Medicine | `/medicine` | Pharmacy er jonno eki flow |
| Food | `/food` | Category onujayi restaurant, variation ar add-on shoho menu |
| Fashion & Lifestyle | `/fashion-lifestyle` | Catalogue, filter, wishlist, size/colour, order |
| Medical services | `/medical-services` | Department onujayi doctor, centre, serial booking |
| All Care Services | `/all-care-services` | Local provider (repair, tutor, event ...) |
| Admin | `/admin` | Role-based access shoho staff panel |

Content customer er **district** (Dhaka, Chittagong ...) diye filter hoy, ar store gula durotto onujayi sort hoy.

## Monorepo

```text
apps/
  web/                 Next.js 16 frontend (App Router, React 19, Tailwind 4)
    src/app/           routes, protita module er ekta folder
    src/lib/api/       typed API client: requests + Zod validation + query keys
    src/hooks/         module onujayi TanStack Query hooks
    src/stores/        Zustand stores (cart, session, favourites, wishlist ...)
    src/demo/          demo mode: axios adapter + sample data
  api/                 Hono + Zod + Drizzle on Postgres/PostGIS
packages/
  shared/              Zod contracts, pricing rules, slugs (duita app ei use kore)
turbo.json             task pipeline
```

- **npm workspaces + Turborepo**: `npm run build` / `lint` / `typecheck` / `test` protita workspace e chole, ar result cache hoy.
- **Shudhu TypeScript**: web app e `allowJs: false`, ar `src` er niche notun `.js` file dile lint atkay.
- `@notension/shared` TypeScript source hishebei thake. Web app eta `transpilePackages` e rakhe, tai Next nijei compile kore.

## Ektu itihash

Frontend age banano chilo, ar koyekta purono backend er sathe kotha bolto (protita service er alada URL: `NEXT_PUBLIC_GROCERY_URL`, `NEXT_PUBLIC_FOOD_URL` ...). Redux use korto. Tarpor dhape dhape modern kora hoy:

1. Redux → Zustand (cart, session, favourites), browser e age theke save kora data migrate kore.
2. Jekhane sekhane fetch → ekta typed API client + TanStack Query.
3. Notun API (`apps/api`) jeta purono backend er **eki path e eki shape er response** dey, module dhore dhore.

Tin number point tai onek choice bujhay: `shop_name`, `paymet_method`, `min_purchage_amount` er moto purono field name (banan bhul shoho), 24-char hex id, ar `/client-app-api/v1/grocery/...` er moto path. Notun API purono contract copy kore, jate component bodlate na hoy.
