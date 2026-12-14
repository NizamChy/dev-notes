---
title: "Data model: catalog, variant ar order"
summary: "Drizzle schema: category tree, option axis shoho product, variant, ar snapshot diye banano order."
---

Schema ache `packages/db/src/schema/` e, bhag kora `auth.ts`, `catalog.ts`, `orders.ts` e.

## Shared column helper

```ts
// packages/db/src/schema/_shared.ts
/** Time-sortable UUIDv7 primary key. */
export const id = () =>
  uuid()
    .primaryKey()
    .$defaultFn(() => uuidv7());
```

UUIDv7 shuru hoy timestamp diye, tai notun row toiri hobar shomoy onujayi sort hoy, ar B-tree index e insert shesh e jay (random v4 er cheye bhalo). Protita table e `...timestamps` o ache (`createdAt`, `$onUpdate` shoho `updatedAt`).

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

Dam ar stock thake variant row te:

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

- Option er jonno `jsonb` keno: ekta product er je kono option axis thakte pare. Filter tobuo Postgres JSON operator diye chole: ``sql`${productVariants.options}->>'Size' = ${filters.size}` ``.
- Dam variant e keno: XXL er dam S er cheye beshi hote pare.
- `compareAtPrice` holo discount dekhanor jonno "ager dam".

## Order holo snapshot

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

Admin jodi agami mashe product er nam ba dam bodlay, purono invoice e tobuo dekhate hobe customer ashole ki kinechilo. Tai order title, label, SKU, image ar dam copy kore rakhe. Delete hole `variantId` `set null` hoy: product muchle o order history thake. Shipping address o ekta `jsonb` snapshot.

## Shohayok table

| Table | Kaj |
| --- | --- |
| `order_events` | timeline: placed, confirmed, cancelled... `actorId` shoho |
| `payments` | protita order e ekta; method `cod`/`sslcommerz`/`bkash`, status |
| `shipments` | courier, tracking code, COD amount (Phase 2 er jonno ready) |
| `inventory_movements` | protita stock change: `delta`, `reason`, order, actor |

`inventory_movements` ekta **audit log**: `stock` column bole ekhon koto ache; movement gulo bole keno.

## Enum

Postgres enum database level ei bhul value atkay: `order_status`, `payment_method`, `payment_status`, `product_status`, `gender`, `user_role`.
