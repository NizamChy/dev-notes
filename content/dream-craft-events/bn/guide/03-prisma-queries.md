---
title: "Prisma client: query, select, pagination"
summary: "একটা shared client, select দিয়ে password লুকানো, dynamic where, count + list একসাথে, aggregate।"
---

## একটা client, একটা pool

```ts
// lib/prisma.ts
import { PrismaPg } from "@prisma/adapter-pg";
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
export const prisma = new PrismaClient({ adapter });
```

- Prisma 7 এ **driver adapter** use হয়: query `pg` driver দিয়ে যায়, তাই Neon/Vercel এ কাজ করে।
- প্রতিটা `PrismaClient` এর নিজের connection pool। প্রতিটা request এ `new PrismaClient()` করলে connection শেষ হয়ে যাবে, তাই module level এ একটা।
- Generated client `src/generated/prisma` এ যায় (`output` দিয়ে set করা), `node_modules` এ না।

## select বনাম include

```ts
const eventSummary = {
  select: { id: true, slug: true, title: true, image: true, startsAt: true, venue: true, city: true, organizerId: true },
} as const;

prisma.booking.findMany({ where, include: { event: eventSummary } });
```

- `include` relation কে যোগ করে (join)।
- `select` শুধু যা চাই তা-ই আনে। `publicUserSelect` এ `passwordHash` নেই, তাই password কখনো response এ যায় না।
- `as const` দিলে TypeScript বোঝে কোন field গুলো আসবে, আর result এর type সেই অনুযায়ী হয়।

## Dynamic where

```ts
const where: Prisma.BookingWhereInput = {
  ...(me.role === "ADMIN" ? {} : { event: { organizerId: me.id } }),   // organizer শুধু নিজের event এর booking
  ...(q.status ? { status: q.status } : {}),
  ...(q.search
    ? { OR: [
        { code: { contains: q.search, mode: "insensitive" } },
        { user: { email: { contains: q.search, mode: "insensitive" } } },
      ] }
    : {}),
};
```

`...(condition ? {...} : {})` pattern এ filter থাকলে যোগ হয়, না থাকলে কিছু না। Relation এর ভিতরে filter (`user: { email: ... }`) Prisma নিজেই join বানায়। `mode: "insensitive"` Postgres এ `ILIKE` হয়।

EventHive এ এটা করতে SQL string আর `$n` index হাতে জোড়া দিতে হয়েছিল। এখানে object, তাই injection এর ভয় নেই আর type check হয়।

## List আর total একসাথে

```ts
const [items, total] = await prisma.$transaction([
  prisma.booking.findMany({ where, orderBy: { createdAt: "desc" }, ...paginate(q.page, q.limit) }),
  prisma.booking.count({ where }),
]);
res.json(paginated(items, total, q.page, q.limit));
```

```ts
export const paginate = (page: number, limit: number) => ({ skip: (page - 1) * limit, take: limit });
// response: { items, meta: { page, limit, total, totalPages } }
```

Array দিয়ে `$transaction` দুইটা query একই snapshot এ চালায়, তাই list আর total এর মধ্যে গরমিল হয় না। `limit` Zod এ `max(50)`, তাই কেউ `?limit=100000` দিয়ে DB কে চাপ দিতে পারে না।

## aggregate আর groupBy (dashboard)

```ts
prisma.booking.aggregate({ where: { status: "PAID" }, _sum: { totalCents: true, quantity: true } });
prisma.user.groupBy({ by: ["role"], _count: { _all: true } });
```

Total revenue আর role অনুযায়ী user count DB তেই গোনা হয়। সব row JS এ এনে `reduce` করলে অনেক data network এ আসত।

## Raw SQL ও লাগলে

```ts
await prisma.$queryRaw`SELECT 1`;   // health check
```

Tagged template, তাই `${value}` দিলেও parameter হয়, injection হয় না। `$queryRawUnsafe` এ string যোগ করলে সেটা হয়, তাই সেটা এড়ানো ভালো।
