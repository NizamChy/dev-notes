---
title: "Database: Drizzle schema, PostGIS and PGlite"
summary: "One store table for four modules, catalogue vs per-store items, a generated geography column, order snapshots, and an embedded Postgres for local runs."
---

Schema lives in `apps/api/src/db/schema/` (`catalog.ts`, `commerce.ts`, `auth.ts`, `food.ts`, `fashion.ts`, `health.ts`, `allcare.ts`, `favourites.ts`).

## One store table for four modules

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

- A grocery shop, a pharmacy and a restaurant share the same columns (address, location, pricing rules), so one table with a `module` enum avoids four copies. Module-specific product fields go in a `jsonb` column `attrs`.
- `location` is a **generated column**: Postgres computes it from latitude/longitude, so it can never drift out of sync. Note `ST_MakePoint(longitude, latitude)`: PostGIS takes x (lng) first.
- **GiST index** on the geography makes distance queries fast; the composite index matches the most common filter (module + district).

## Catalogue vs store item

```text
product     master entry: title, pack size, unit, image, type   (one "Miniket Rice 5kg")
store_item  that product as one store sells it: sale price, stock, max per order
```

`unique("store_item_store_product")` stops a store listing the same product twice. Promo lists (Special Offer, Deal of the Day) are a `text[]` column `custom_type_ids` with a **GIN index**, so "items in this promo" is one indexed array lookup.

## Money and ids

```ts
const money = (name: string) =>
  numeric(name, { precision: 12, scale: 2, mode: "number" }).notNull().default(0);
```

`numeric(12,2)` stores exact decimals (no float rounding in the database), read back as a JS number.

```ts
// apps/api/src/db/ids.ts
export const objectId = (): string =>
  Math.floor(Date.now() / 1000).toString(16).padStart(8, "0") + randomBytes(8).toString("hex");
```

Ids are 24-char hex strings in MongoDB ObjectId layout, because the frontend's URLs and carts saved in browsers already used ids of that shape.

## Orders keep a snapshot

```ts
// apps/api/src/db/schema/commerce.ts
// Running numbers behind CUS0000001 and GRO-20261120-2001.
export const orderNumberSeq = pgSequence("order_number_seq", { startWith: 2001 });
export const ORDER_STATUSES = ["Pending", "Accepted", "Processing", "On the way", "Delivered", "Cancelled"] as const;
```

- `order_item` copies title, price, image etc. at the time of sale. If the store edits the product later, old orders don't change.
- Human-readable codes come from **Postgres sequences**, which are safe under concurrency (two orders never get the same number).
- The delivery address is a typed `jsonb` (`$type<DeliveryInfo>()`).

## PGlite locally, Neon in production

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

- With `DATABASE_URL`: a normal `pg` pool (Neon in production).
- Without it: **PGlite**, Postgres compiled to WebAssembly, with the PostGIS extension, stored in a folder. Nothing to install; tests use it in memory.
- Both give the same Drizzle query builder, so the rest of the code doesn't care.
- Schema changes: `npm run db:generate -w api` writes SQL into `drizzle/`, `db:migrate` applies it.
