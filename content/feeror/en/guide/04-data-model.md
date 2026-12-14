---
title: "Data model: catalog, variants and orders"
summary: "The Drizzle schema: categories tree, products with option axes, variants, and orders built from snapshots."
---

The schema lives in `packages/db/src/schema/` and is split into `auth.ts`, `catalog.ts`, `orders.ts`.

## Shared column helpers

```ts
// packages/db/src/schema/_shared.ts
/** Time-sortable UUIDv7 primary key. */
export const id = () =>
  uuid()
    .primaryKey()
    .$defaultFn(() => uuidv7());
```

UUIDv7 starts with a timestamp, so new rows sort by creation time and B-tree inserts stay at the end of the index (better than random v4). Every table also spreads `...timestamps` (`createdAt`, `updatedAt` with `$onUpdate`).

## Catalog

```text
categories        self-referencing parentId → a tree (Men > Shirts > Oxford)
products          title, slug, gender, status (draft/active/archived), fabric, care, SEO
product_options   option axes: Size [S, M, L], Colour [Black, Bone]
product_variants  one row per combination: sku, options (jsonb), price, stock
product_images    url, position, optional colour
size_guides       a jsonb table of measurements
collections       + collection_products (many-to-many)
```

The variant row is where price and stock live:

```ts
// packages/db/src/schema/catalog.ts
/** e.g. { Size: "M", Colour: "Black" } */
options: jsonb().$type<Record<string, string>>().notNull(),
price: integer().notNull(),
compareAtPrice: integer(),
costPrice: integer(),
stock: integer().notNull().default(0),
lowStockThreshold: integer().notNull().default(3),
```

- Why `jsonb` for options: a product can have any option axes. Filters still work with Postgres JSON operators: ``sql`${productVariants.options}->>'Size' = ${filters.size}` ``.
- Why price on the variant: an XXL can cost more than an S.
- `compareAtPrice` is the "was" price for showing a discount.

## Orders are snapshots

```ts
// packages/db/src/schema/orders.ts
export const orderItems = pgTable("order_items", {
  // ...
  variantId: uuid().references(() => productVariants.id, { onDelete: "set null" }),
  // Snapshots, so later product edits never change past orders
  productTitle: text().notNull(),
  variantLabel: text().notNull(),
  sku: text().notNull(),
  imageUrl: text(),
  unitPrice: integer().notNull(),
```

If the admin renames a product or changes its price next month, an old invoice must still show what the customer actually bought. So the order copies title, label, SKU, image and price. `variantId` is `set null` on delete: the product can be removed without deleting order history. The shipping address is also a `jsonb` snapshot.

## Supporting tables

| Table | Purpose |
| --- | --- |
| `order_events` | timeline: placed, confirmed, cancelled... with `actorId` |
| `payments` | one per order; method `cod`/`sslcommerz`/`bkash`, status |
| `shipments` | courier, tracking code, COD amount (ready for Phase 2) |
| `inventory_movements` | every stock change: `delta`, `reason`, order, actor |

`inventory_movements` is an **audit log**: the `stock` column says how many there are now; the movements say why.

## Enums

Postgres enums keep bad values out at the database level: `order_status`, `payment_method`, `payment_status`, `product_status`, `gender`, `user_role`.
