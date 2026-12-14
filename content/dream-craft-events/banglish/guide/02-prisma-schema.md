---
title: "Prisma schema: model, relation, enum"
summary: "schema.prisma kivabe table, foreign key ar index hoye jay, ar raw SQL er shathe tulona."
---

## Ekta model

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

| Prisma | SQL e ja hoy |
| --- | --- |
| `@id @default(cuid())` | `PRIMARY KEY`, id Prisma (JS) banay, DB na |
| `String?` | `NULL` allowed |
| `@unique` | `UNIQUE` constraint |
| `@relation(... onDelete: Cascade)` | `FOREIGN KEY ... ON DELETE CASCADE` |
| `@updatedAt` | Prisma protita update e time boshay (EventHive e eta trigger diye korte hoyechilo) |
| `@@index([status])` | `CREATE INDEX` |
| `enum PaymentStatus` | Postgres `CREATE TYPE ... AS ENUM` |

`user User` field ta DB te column na. Eta shudhu Prisma ke bole dey join kivabe hobe, jate `include: { user: true }` likha jay.

## onDelete: kokhon ki

```prisma
organizer User     @relation("EventOrganizer", ..., onDelete: Restrict)  // event thakle organizer delete hobe na
user      User     @relation(..., onDelete: Cascade)                      // user gele tar booking o jabe
product   Product? @relation(..., onDelete: SetNull)                      // product mucle order item thakbe, productId null
```

`OrderItem` e `name`, `image`, `priceCents` copy kore rakha hoy. Product pore delete ba price change holeo purono order e kena shomoyer data thik thake. Eke bole **snapshot**.

## Composite primary key

```prisma
model WishlistItem {
  userId  String
  eventId String
  @@id([userId, eventId])   // ekjon user ekta event ek bar e wishlist e rakhte pare
}
```

Alada id lagche na. Duplicate athkanor kaj ta primary key nijei kore.

## Taka keno `Int` e (`*Cents`)?

```prisma
standardPriceCents Int   // 1 BDT = 100 poisha
```

Float e `0.1 + 0.2 = 0.30000000000000004`. Tai shob taka poisha te integer hishebe rakha hoy, ar dekhanor shomoy 100 diye bhag kora hoy. EventHive e `NUMERIC(10,2)` chilo, eta arekta poddhoti. Duitai thik, kintu float kokhono na.

## Migration

```bash
npx prisma migrate dev --name init   # schema theke SQL banay, local DB te chalay
npx prisma migrate deploy            # production e shudhu baki migration chalay
```

`prisma/migrations/<time>_<name>/migration.sql` e asol SQL thake, git e commit hoy. Review korar shomoy ei SQL dekhe bujha jay DB te ki bodlabe.

## Prisma bonam raw SQL (EventHive)

| | Raw SQL (EventHive) | Prisma (Dream Craft) |
| --- | --- | --- |
| Type | Row er type nijer likhte hoy | Schema theke auto type |
| Injection | `$1` parameter mone rakhte hoy | Default e parameterized |
| Complex query | Puro shadhinota | Kichu jinish `$queryRaw` lage |
| Lock | `SELECT ... FOR UPDATE` | Shorashori nai, conditional update use hoy (section 7) |
| Schema change | Migration SQL nijer likhte hoy | `migrate dev` generate kore |
