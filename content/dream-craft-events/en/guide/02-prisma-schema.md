---
title: "Prisma schema: model, relation, enum"
summary: "How schema.prisma becomes tables, foreign keys and indexes, and how it compares to raw SQL."
---

## A model

```prisma
model Booking {
  id             String        @id @default(cuid())
  code           String        @unique
  userId         String
  user           User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  eventId        String
  event          Event         @relation(fields: [eventId], references: [id], onDelete: Cascade)
  tier           TicketTier
  quantity       Int
  unitPriceCents Int
  totalCents     Int
  status         PaymentStatus @default(PENDING)
  transactionId  String?       @unique
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt

  @@index([userId])
  @@index([eventId])
  @@index([status])
}
```

| Prisma | What it becomes in SQL |
| --- | --- |
| `@id @default(cuid())` | `PRIMARY KEY`, the id is made by Prisma (JS), not the DB |
| `String?` | `NULL` allowed |
| `@unique` | `UNIQUE` constraint |
| `@relation(... onDelete: Cascade)` | `FOREIGN KEY ... ON DELETE CASCADE` |
| `@updatedAt` | Prisma sets the time on every update (in EventHive this needed a trigger) |
| `@@index([status])` | `CREATE INDEX` |
| `enum PaymentStatus` | Postgres `CREATE TYPE ... AS ENUM` |

The `user User` field is not a column in the DB. It only tells Prisma how to do the join, so you can write `include: { user: true }`.

## onDelete: which one when

```prisma
organizer User     @relation("EventOrganizer", ..., onDelete: Restrict)  // organizer can't be deleted while they have events
user      User     @relation(..., onDelete: Cascade)                      // if the user goes, their bookings go too
product   Product? @relation(..., onDelete: SetNull)                      // if the product is deleted, the order item stays, productId becomes null
```

`OrderItem` keeps a copy of `name`, `image` and `priceCents`. Even if the product is later deleted or its price changes, an old order keeps the data from the time of purchase. This is called a **snapshot**.

## Composite primary key

```prisma
model WishlistItem {
  userId  String
  eventId String
  @@id([userId, eventId])   // a user can put an event in the wishlist only once
}
```

No separate id is needed. The primary key itself does the job of blocking duplicates.

## Why is money an `Int` (`*Cents`)?

```prisma
standardPriceCents Int   // 1 BDT = 100 poisha
```

With float, `0.1 + 0.2 = 0.30000000000000004`. So all money is stored as an integer in poisha, and divided by 100 when shown. EventHive used `NUMERIC(10,2)`, which is another way. Both are fine, but never float.

## Migration

```bash
npx prisma migrate dev --name init   # builds SQL from the schema and runs it on the local DB
npx prisma migrate deploy            # in production, only runs the pending migrations
```

The actual SQL lives in `prisma/migrations/<time>_<name>/migration.sql` and is committed to git. When reviewing, you can read this SQL to see what will change in the DB.

## Prisma vs raw SQL (EventHive)

| | Raw SQL (EventHive) | Prisma (Dream Craft) |
| --- | --- | --- |
| Type | You write row types yourself | Types generated from the schema |
| Injection | You must remember `$1` parameters | Parameterized by default |
| Complex query | Full freedom | Some things need `$queryRaw` |
| Lock | `SELECT ... FOR UPDATE` | Not directly, a conditional update is used (section 7) |
| Schema change | You write the migration SQL yourself | `migrate dev` generates it |
