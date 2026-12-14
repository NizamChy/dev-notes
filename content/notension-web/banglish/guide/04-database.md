---
title: "Database: Drizzle schema, PostGIS ar PGlite"
summary: "Char module er jonno ekta store table, catalogue bonam store er item, generated geography column, order er snapshot, ar local e embedded Postgres."
---

Schema thake `apps/api/src/db/schema/` e (`catalog.ts`, `commerce.ts`, `auth.ts`, `food.ts`, `fashion.ts`, `health.ts`, `allcare.ts`, `favourites.ts`).

## Char module er jonno ekta store table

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

- Grocery dokan, pharmacy ar restaurant er column eki (address, location, pricing rule), tai `module` enum shoho ekta table e char ta copy lage na. Module-specific product field jay `jsonb` column `attrs` e.
- `location` ekta **generated column**: Postgres nijei latitude/longitude theke hishab kore, tai kokhono mil harabe na. Kheyal koro `ST_MakePoint(longitude, latitude)`: PostGIS age x (lng) ney.
- Geography te **GiST index** distance query fast kore; composite index ta shobcheye common filter (module + district) er sathe mile.

## Catalogue bonam store item

```text
product     master entry: title, pack size, unit, image, type   (ekta "Miniket Rice 5kg")
store_item  oi product ekta store je dame bechey: sale price, stock, max per order
```

`unique("store_item_store_product")` ekta store ke eki product duibar list korte dey na. Promo list (Special Offer, Deal of the Day) holo `text[]` column `custom_type_ids`, **GIN index** shoho, tai "ei promo er item" ekta indexed array lookup.

## Taka ar id

```ts
const money = (name: string) =>
  numeric(name, { precision: 12, scale: 2, mode: "number" }).notNull().default(0);
```

`numeric(12,2)` thik thik decimal rakhe (database e float er rounding nai), ar JS number hisebe pora hoy.

```ts
// apps/api/src/db/ids.ts
export const objectId = (): string =>
  Math.floor(Date.now() / 1000).toString(16).padStart(8, "0") + randomBytes(8).toString("hex");
```

Id gula MongoDB ObjectId layout er 24-char hex string, karon frontend er URL ar browser e save kora cart age thekei ei shape er id use korto.

## Order snapshot rakhe

```ts
// apps/api/src/db/schema/commerce.ts
// Running numbers behind CUS0000001 and GRO-20261120-2001.
export const orderNumberSeq = pgSequence("order_number_seq", { startWith: 2001 });
export const ORDER_STATUSES = ["Pending", "Accepted", "Processing", "On the way", "Delivered", "Cancelled"] as const;
```

- `order_item` bikrir shomoy er title, price, image copy kore rakhe. Pore store product edit korleo purono order bodlay na.
- Manush-porar moto code ashe **Postgres sequence** theke, jeta concurrency te safe (duita order kokhono eki number pay na).
- Delivery address ekta typed `jsonb` (`$type<DeliveryInfo>()`).

## Local e PGlite, production e Neon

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

- `DATABASE_URL` thakle: shadharon `pg` pool (production e Neon).
- Na thakle: **PGlite**, WebAssembly te compile kora Postgres, PostGIS extension shoho, ekta folder e save hoy. Kichu install korte hoy na; test e memory te chole.
- Duitai eki Drizzle query builder dey, tai baki code er kichu jay ashe na.
- Schema bodlale: `npm run db:generate -w api` `drizzle/` e SQL lekhe, `db:migrate` ta apply kore.
