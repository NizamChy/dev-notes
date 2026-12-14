---
title: "Prisma client: query, select, pagination"
summary: "One shared client, hiding the password with select, dynamic where, count + list together, aggregate."
---

## One client, one pool

```ts
// lib/prisma.ts
import { PrismaPg } from "@prisma/adapter-pg";
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
export const prisma = new PrismaClient({ adapter });
```

- Prisma 7 uses a **driver adapter**: queries go through the `pg` driver, so it works on Neon/Vercel.
- Each `PrismaClient` has its own connection pool. If you do `new PrismaClient()` on every request, you run out of connections, so there is one at module level.
- The generated client goes into `src/generated/prisma` (set with `output`), not `node_modules`.

## select vs include

```ts
const eventSummary = {
  select: { id: true, slug: true, title: true, image: true, startsAt: true, venue: true, city: true, organizerId: true },
} as const;

prisma.booking.findMany({ where, include: { event: eventSummary } });
```

- `include` adds a relation (a join).
- `select` brings only what you ask for. `publicUserSelect` has no `passwordHash`, so the password never goes into a response.
- With `as const`, TypeScript knows which fields will come back, and the result type matches.

## Dynamic where

```ts
const where: Prisma.BookingWhereInput = {
  ...(me.role === "ADMIN" ? {} : { event: { organizerId: me.id } }),   // an organizer sees only bookings for their own events
  ...(q.status ? { status: q.status } : {}),
  ...(q.search
    ? { OR: [
        { code: { contains: q.search, mode: "insensitive" } },
        { user: { email: { contains: q.search, mode: "insensitive" } } },
      ] }
    : {}),
};
```

With the `...(condition ? {...} : {})` pattern, a filter is added if it is present, and nothing otherwise. For a filter inside a relation (`user: { email: ... }`), Prisma builds the join itself. `mode: "insensitive"` becomes `ILIKE` in Postgres.

In EventHive, doing this meant joining SQL strings and `$n` indexes by hand. Here it's an object, so there's no injection risk and types are checked.

## List and total together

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

`$transaction` with an array runs both queries on the same snapshot, so the list and the total never disagree. `limit` has `max(50)` in Zod, so nobody can load the DB with `?limit=100000`.

## aggregate and groupBy (dashboard)

```ts
prisma.booking.aggregate({ where: { status: "PAID" }, _sum: { totalCents: true, quantity: true } });
prisma.user.groupBy({ by: ["role"], _count: { _all: true } });
```

Total revenue and user count by role are counted in the DB itself. Bringing every row into JS and using `reduce` would send a lot of data over the network.

## When you still need raw SQL

```ts
await prisma.$queryRaw`SELECT 1`;   // health check
```

It's a tagged template, so even `${value}` becomes a parameter, and there is no injection. With `$queryRawUnsafe`, joining strings does allow it, so it's better to avoid that.
