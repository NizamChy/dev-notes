---
title: "Prisma schema: model, relation, enum"
summary: "schema.prisma কীভাবে table, foreign key আর index হয়ে যায়, আর raw SQL এর সাথে তুলনা।"
---

## একটা model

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

| Prisma | SQL এ যা হয় |
| --- | --- |
| `@id @default(cuid())` | `PRIMARY KEY`, id Prisma (JS) বানায়, DB না |
| `String?` | `NULL` allowed |
| `@unique` | `UNIQUE` constraint |
| `@relation(... onDelete: Cascade)` | `FOREIGN KEY ... ON DELETE CASCADE` |
| `@updatedAt` | Prisma প্রতিটা update এ time বসায় (EventHive এ এটা trigger দিয়ে করতে হয়েছিল) |
| `@@index([status])` | `CREATE INDEX` |
| `enum PaymentStatus` | Postgres `CREATE TYPE ... AS ENUM` |

`user User` field টা DB তে column না। এটা শুধু Prisma কে বলে দেয় join কীভাবে হবে, যাতে `include: { user: true }` লেখা যায়।

## onDelete: কখন কী

```prisma
organizer User     @relation("EventOrganizer", ..., onDelete: Restrict)  // event থাকলে organizer delete হবে না
user      User     @relation(..., onDelete: Cascade)                      // user গেলে তার booking ও যাবে
product   Product? @relation(..., onDelete: SetNull)                      // product মুছলে order item থাকবে, productId null
```

`OrderItem` এ `name`, `image`, `priceCents` copy করে রাখা হয়। Product পরে delete বা price change হলেও পুরনো order এ কেনার সময়ের data ঠিক থাকে। একে বলে **snapshot**।

## Composite primary key

```prisma
model WishlistItem {
  userId  String
  eventId String
  @@id([userId, eventId])   // একজন user একটা event একবারই wishlist এ রাখতে পারে
}
```

আলাদা id লাগছে না। Duplicate আটকানোর কাজটা primary key নিজেই করে।

## টাকা কেন `Int` এ (`*Cents`)?

```prisma
standardPriceCents Int   // 1 BDT = 100 পয়সা
```

Float এ `0.1 + 0.2 = 0.30000000000000004`। তাই সব টাকা পয়সাতে integer হিসেবে রাখা হয়, আর দেখানোর সময় 100 দিয়ে ভাগ করা হয়। EventHive এ `NUMERIC(10,2)` ছিল, এটা আরেকটা পদ্ধতি। দুইটাই ঠিক, কিন্তু float কখনো না।

## Migration

```bash
npx prisma migrate dev --name init   # schema থেকে SQL বানায়, local DB তে চালায়
npx prisma migrate deploy            # production এ শুধু বাকি migration চালায়
```

`prisma/migrations/<time>_<name>/migration.sql` এ আসল SQL থাকে, git এ commit হয়। Review করার সময় এই SQL দেখে বোঝা যায় DB তে কী বদলাবে।

## Prisma বনাম raw SQL (EventHive)

| | Raw SQL (EventHive) | Prisma (Dream Craft) |
| --- | --- | --- |
| Type | Row এর type নিজে লিখতে হয় | Schema থেকে auto type |
| Injection | `$1` parameter মনে রাখতে হয় | Default এ parameterized |
| Complex query | পুরো স্বাধীনতা | কিছু জিনিসে `$queryRaw` লাগে |
| Lock | `SELECT ... FOR UPDATE` | সরাসরি নেই, conditional update use হয় (section 7) |
| Schema change | Migration SQL নিজে লিখতে হয় | `migrate dev` generate করে |
