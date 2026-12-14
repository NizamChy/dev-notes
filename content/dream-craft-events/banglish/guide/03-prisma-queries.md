---
title: "Prisma client: query, select, pagination"
summary: "Ekta shared client, select diye password lukano, dynamic where, count + list eksathe, aggregate."
---

## Ekta client, ekta pool

```ts
// lib/prisma.ts
import { PrismaPg } from "@prisma/adapter-pg";
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
export const prisma = new PrismaClient({ adapter });
```

- Prisma 7 e **driver adapter** use hoy: query `pg` driver diye jay, tai Neon/Vercel e kaj kore.
- Protita `PrismaClient` er nijer connection pool. Protita request e `new PrismaClient()` korle connection shesh hoye jabe, tai module level e ekta.
- Generated client `src/generated/prisma` e jay (`output` diye set kora), `node_modules` e na.

## select bonam include

```ts
const eventSummary = {
  select: { id: true, slug: true, title: true, image: true, startsAt: true, venue: true, city: true, organizerId: true },
} as const;

prisma.booking.findMany({ where, include: { event: eventSummary } });
```

- `include` relation ke jog kore (join).
- `select` shudhu ja chai tai ane. `publicUserSelect` e `passwordHash` nai, tai password kokhono response e jay na.
- `as const` dile TypeScript bujhe kon field gulo ashbe, ar result er type sei onujayi hoy.

## Dynamic where

```ts
const where: Prisma.BookingWhereInput = {
  ...(me.role === "ADMIN" ? {} : { event: { organizerId: me.id } }),   // organizer shudhu nijer event er booking
  ...(q.status ? { status: q.status } : {}),
  ...(q.search
    ? { OR: [
        { code: { contains: q.search, mode: "insensitive" } },
        { user: { email: { contains: q.search, mode: "insensitive" } } },
      ] }
    : {}),
};
```

`...(condition ? {...} : {})` pattern e filter thakle jog hoy, na thakle kichu na. Relation er bhitore filter (`user: { email: ... }`) Prisma nijei join banay. `mode: "insensitive"` Postgres e `ILIKE` hoy.

EventHive e eta korte SQL string ar `$n` index hate jor dite hoyechilo. Ekhane object, tai injection er bhoy nai ar type check hoy.

## List ar total eksathe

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

Array diye `$transaction` duita query eki snapshot e chalay, tai list ar total er moddhe gormil hoy na. `limit` Zod e `max(50)`, tai keu `?limit=100000` diye DB ke chap dite pare na.

## aggregate ar groupBy (dashboard)

```ts
prisma.booking.aggregate({ where: { status: "PAID" }, _sum: { totalCents: true, quantity: true } });
prisma.user.groupBy({ by: ["role"], _count: { _all: true } });
```

Total revenue ar role onujayi user count DB tei gona hoy. Shob row JS e ene `reduce` korle onek data network e ashto.

## Raw SQL o lagle

```ts
await prisma.$queryRaw`SELECT 1`;   // health check
```

Tagged template, tai `${value}` dileo parameter hoy, injection hoy na. `$queryRawUnsafe` e string jog korle seta hoy, tai seta edano bhalo.
