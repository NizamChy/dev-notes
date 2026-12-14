---
title: "Data model: catalog, variant আর order"
summary: "Drizzle schema: category tree, option axis সহ product, variant, আর snapshot দিয়ে বানানো order।"
---

Schema আছে `packages/db/src/schema/`-এ, ভাগ করা `auth.ts`, `catalog.ts`, `orders.ts`-এ।

## Shared column helper

```ts
// packages/db/src/schema/_shared.ts
/** Time-sortable UUIDv7 primary key. */
export const id = () =>
  uuid()
    .primaryKey()
    .$defaultFn(() => uuidv7());
```

UUIDv7 শুরু হয় timestamp দিয়ে, তাই নতুন row তৈরির সময় অনুযায়ী sort হয়, আর B-tree index-এ insert শেষে যায় (random v4-এর চেয়ে ভালো)। প্রতিটা table-এ `...timestamps`-ও আছে (`createdAt`, `$onUpdate` সহ `updatedAt`)।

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

দাম আর stock থাকে variant row-তে:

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

- Option-এর জন্য `jsonb` কেন: একটা product-এর যেকোনো option axis থাকতে পারে। Filter তবুও Postgres JSON operator দিয়ে চলে: ``sql`${productVariants.options}->>'Size' = ${filters.size}` ``।
- দাম variant-এ কেন: XXL-এর দাম S-এর চেয়ে বেশি হতে পারে।
- `compareAtPrice` হলো discount দেখানোর জন্য "আগের দাম"।

## Order হলো snapshot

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

Admin যদি আগামী মাসে product-এর নাম বা দাম বদলায়, পুরনো invoice-এ তবুও দেখাতে হবে customer আসলে কী কিনেছিল। তাই order title, label, SKU, image আর দাম copy করে রাখে। Delete হলে `variantId` `set null` হয়: product মুছলেও order history থাকে। Shipping address-ও একটা `jsonb` snapshot।

## সহায়ক table

| Table | কাজ |
| --- | --- |
| `order_events` | timeline: placed, confirmed, cancelled... `actorId` সহ |
| `payments` | প্রতিটা order-এ একটা; method `cod`/`sslcommerz`/`bkash`, status |
| `shipments` | courier, tracking code, COD amount (Phase 2-এর জন্য ready) |
| `inventory_movements` | প্রতিটা stock change: `delta`, `reason`, order, actor |

`inventory_movements` একটা **audit log**: `stock` column বলে এখন কত আছে; movement গুলো বলে কেন।

## Enum

Postgres enum database level-এই ভুল value আটকায়: `order_status`, `payment_method`, `payment_status`, `product_status`, `gender`, `user_role`।
