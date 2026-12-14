---
title: "NoTension কী, আর repo টা কীভাবে সাজানো"
summary: "ছয় রকম service-এর একটা site, একটা Turborepo monorepo-তে Next.js frontend আর Hono API, আর একটা shared package যেটা দুজনেই ব্যবহার করে।"
---

NoTension বাংলাদেশের জন্য একটা multi-service marketplace। একজন customer, একটা login, একটা location, আর সেখান থেকে:

| Module | Route | কী করে |
| --- | --- | --- |
| Grocery | `/grocery` | কাছের grocery store, item, cart, checkout, order |
| Medicine | `/medicine` | Pharmacy-র জন্য একই flow |
| Food | `/food` | Category অনুযায়ী restaurant, variation আর add-on সহ menu |
| Fashion & Lifestyle | `/fashion-lifestyle` | Catalogue, filter, wishlist, size/colour, order |
| Medical services | `/medical-services` | Department অনুযায়ী doctor, centre, serial booking |
| All Care Services | `/all-care-services` | Local provider (repair, tutor, event ...) |
| Admin | `/admin` | Role-based access সহ staff panel |

Content customer-এর **district** (Dhaka, Chittagong ...) দিয়ে filter হয়, আর store গুলো দূরত্ব অনুযায়ী sort হয়।

## Monorepo

```text
apps/
  web/                 Next.js 16 frontend (App Router, React 19, Tailwind 4)
    src/app/           routes, প্রতিটা module-এর একটা folder
    src/lib/api/       typed API client: requests + Zod validation + query keys
    src/hooks/         module অনুযায়ী TanStack Query hooks
    src/stores/        Zustand stores (cart, session, favourites, wishlist ...)
    src/demo/          demo mode: axios adapter + sample data
  api/                 Hono + Zod + Drizzle on Postgres/PostGIS
packages/
  shared/              Zod contracts, pricing rules, slugs (দুটো app-ই ব্যবহার করে)
turbo.json             task pipeline
```

- **npm workspaces + Turborepo**: `npm run build` / `lint` / `typecheck` / `test` প্রতিটা workspace-এ চলে, আর result cache হয়।
- **শুধু TypeScript**: web app-এ `allowJs: false`, আর `src`-এর নিচে নতুন `.js` file দিলে lint আটকায়।
- `@notension/shared` TypeScript source হিসেবেই থাকে। Web app এটা `transpilePackages`-এ রাখে, তাই Next নিজেই compile করে।

## একটু ইতিহাস

Frontend আগে বানানো ছিল, আর কয়েকটা পুরোনো backend-এর সাথে কথা বলত (প্রতিটা service-এর আলাদা URL: `NEXT_PUBLIC_GROCERY_URL`, `NEXT_PUBLIC_FOOD_URL` ...)। Redux ব্যবহার করত। তারপর ধাপে ধাপে modern করা হয়:

1. Redux → Zustand (cart, session, favourites), browser-এ আগে থেকে save করা data migrate করে।
2. যেখানে-সেখানে fetch → একটা typed API client + TanStack Query।
3. নতুন API (`apps/api`) যেটা পুরোনো backend-এর **একই path-এ একই shape-এর response** দেয়, module ধরে ধরে।

তিন নম্বর point-টাই অনেক choice বোঝায়: `shop_name`, `paymet_method`, `min_purchage_amount`-এর মতো পুরোনো field name (বানান ভুল সহ), 24-char hex id, আর `/client-app-api/v1/grocery/...`-এর মতো path। নতুন API পুরোনো contract copy করে, যাতে component বদলাতে না হয়।
