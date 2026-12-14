---
title: "Database: Drizzle schema, PostGIS আর PGlite"
summary: "চার module-এর জন্য একটা store table, catalogue বনাম store-এর item, generated geography column, order-এর snapshot, আর local-এ embedded Postgres।"
---

Schema থাকে `apps/api/src/db/schema/`-এ (`catalog.ts`, `commerce.ts`, `auth.ts`, `food.ts`, `fashion.ts`, `health.ts`, `allcare.ts`, `favourites.ts`)।

## চার module-এর জন্য একটা store table

```ts
// apps/api/src/db/schema/catalog.ts
export const MODULES = ["grocery", "medicine", "food", "fashion"] as const;
export const moduleEnum = pgEnum("module", MODULES);

export const stores = pgTable("store", {
  id: id(),
  module: moduleEnum("module").notNull(),
  code: text("code").notNull().unique(), // custom_store_id, e.g. GS260001
  ...
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  location: geographyPoint("location").generatedAlwaysAs(
    sql`ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography`,
  ),
  ...
}, (t) => [
  index("store_module_district_idx").on(t.module, t.districtId),
  index("store_location_idx").using("gist", t.location),
]);
```

- Grocery দোকান, pharmacy আর restaurant-এর column একই (address, location, pricing rule), তাই `module` enum সহ একটা table-এ চারটা copy লাগে না। Module-specific product field যায় `jsonb` column `attrs`-এ।
- `location` একটা **generated column**: Postgres নিজেই latitude/longitude থেকে হিসাব করে, তাই কখনো মিল হারাবে না। খেয়াল করো `ST_MakePoint(longitude, latitude)`: PostGIS আগে x (lng) নেয়।
- Geography-তে **GiST index** distance query fast করে; composite index টা সবচেয়ে common filter (module + district)-এর সাথে মেলে।

## Catalogue বনাম store item

```text
product     master entry: title, pack size, unit, image, type   (একটা "Miniket Rice 5kg")
store_item  ওই product একটা store যে দামে বেচে: sale price, stock, max per order
```

`unique("store_item_store_product")` একটা store-কে একই product দুবার list করতে দেয় না। Promo list (Special Offer, Deal of the Day) হলো `text[]` column `custom_type_ids`, **GIN index** সহ, তাই "এই promo-র item" একটা indexed array lookup।

## টাকা আর id

```ts
const money = (name: string) =>
  numeric(name, { precision: 12, scale: 2, mode: "number" }).notNull().default(0);
```

`numeric(12,2)` ঠিক ঠিক decimal রাখে (database-এ float-এর rounding নেই), আর JS number হিসেবে পড়া হয়।

```ts
// apps/api/src/db/ids.ts
export const objectId = (): string =>
  Math.floor(Date.now() / 1000).toString(16).padStart(8, "0") + randomBytes(8).toString("hex");
```

Id গুলো MongoDB ObjectId layout-এর 24-char hex string, কারণ frontend-এর URL আর browser-এ save করা cart আগে থেকেই এই shape-এর id ব্যবহার করত।

## Order snapshot রাখে

```ts
// apps/api/src/db/schema/commerce.ts
// Running numbers behind CUS0000001 and GRO-20261120-2001.
export const orderNumberSeq = pgSequence("order_number_seq", { startWith: 2001 });
export const ORDER_STATUSES = ["Pending", "Accepted", "Processing", "On the way", "Delivered", "Cancelled"] as const;
```

- `order_item` বিক্রির সময়ের title, price, image copy করে রাখে। পরে store product edit করলেও পুরোনো order বদলায় না।
- মানুষ-পড়ার মতো code আসে **Postgres sequence** থেকে, যেটা concurrency-তে safe (দুটো order কখনো একই number পায় না)।
- Delivery address একটা typed `jsonb` (`$type<DeliveryInfo>()`)।

## Local-এ PGlite, production-এ Neon

```ts
// apps/api/src/db/client.ts
if (opts.url) {
  const pool = new pg.Pool({ connectionString: opts.url, max: 5 });
  ...
}
// Loaded only here, so production (Postgres) never loads the WebAssembly build.
const [{ PGlite }, { postgis }, ...] = await Promise.all([
  import("@electric-sql/pglite"),
  import("@electric-sql/pglite-postgis"),
  ...
```

- `DATABASE_URL` থাকলে: সাধারণ `pg` pool (production-এ Neon)।
- না থাকলে: **PGlite**, WebAssembly-তে compile করা Postgres, PostGIS extension সহ, একটা folder-এ save হয়। কিছু install করতে হয় না; test-এ memory-তে চলে।
- দুটোই একই Drizzle query builder দেয়, তাই বাকি code-এর কিছু যায় আসে না।
- Schema বদলালে: `npm run db:generate -w api` `drizzle/`-এ SQL লেখে, `db:migrate` সেটা apply করে।
