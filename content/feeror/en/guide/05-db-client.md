---
title: "The database client: Neon WebSocket pool and a lazy Proxy"
summary: "Why the Pool driver (transactions), and why the client is created on first use."
---

```ts
// packages/db/src/index.ts
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";

// The WebSocket driver supports interactive transactions (needed for checkout stock reservation).
if (typeof WebSocket === "undefined") neonConfig.webSocketConstructor = ws;
```

## Why the WebSocket `Pool`, not the HTTP driver

Neon offers two drivers:

- **HTTP** (`neon()`): one query per request. Fast, but no interactive transactions (you cannot read, decide in JS, then write in the same transaction).
- **WebSocket** (`Pool`): a real Postgres session, so `db.transaction(async (tx) => { ... })` works.

Checkout needs the second: read variants, reserve stock row by row, throw if one fails, and have everything roll back. On Node versions without a global `WebSocket`, the `ws` package fills in.

## Lazy creation with a Proxy

```ts
// packages/db/src/index.ts
/** Lazily created so builds without DATABASE_URL don't crash at import time. */
export const db: Db = new Proxy({} as Db, {
  get(_t, prop) {
    globalForDb.__feerorDb ??= createDb();
    const value = Reflect.get(globalForDb.__feerorDb, prop);
    return typeof value === "function" ? value.bind(globalForDb.__feerorDb) : value;
  },
});
```

Two problems solved:

1. **Import time vs use time.** `createDb()` throws if `DATABASE_URL` is missing. CI runs typecheck, lint and tests without the secret (the workflow comment says production builds run on Vercel, which holds the secrets). Creating the client only on first property access means importing `@feeror/db` never crashes.
2. **One pool, not many.** The instance is stored on `globalThis`, so hot reload in development does not open a new pool on every file change.

`.bind(...)` matters: methods like `db.select` use `this`, and without binding `this` would be the empty Proxy target.

## Other details

```ts
return drizzle({ client: new Pool({ connectionString: url }), schema, casing: "snake_case" });
```

`casing: "snake_case"` lets the schema use camelCase keys (`createdAt`) while the columns are `created_at`. The package also re-exports `drizzle-orm` and a `Tx` type, so apps import `eq`, `sql` and `Tx` from `@feeror/db` and always use the same Drizzle version.
