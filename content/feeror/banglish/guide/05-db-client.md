---
title: "Database client: Neon WebSocket pool ar lazy Proxy"
summary: "Pool driver keno (transaction), ar client keno prothom use er shomoy toiri hoy."
---

```ts
// packages/db/src/index.ts
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";

// The WebSocket driver supports interactive transactions (needed for checkout stock reservation).
if (typeof WebSocket === "undefined") neonConfig.webSocketConstructor = ws;
```

## HTTP driver na, WebSocket `Pool` keno

Neon e duita driver ache:

- **HTTP** (`neon()`): protita request e ekta query. Druto, kintu interactive transaction nai (eki transaction e pora, JS e decide kora, tarpor lekha jay na).
- **WebSocket** (`Pool`): ashol Postgres session, tai `db.transaction(async (tx) => { ... })` kaj kore.

Checkout e ditiyo ta lage: variant pora, row dhore dhore stock reserve kora, ekta fail hole throw, ar shob rollback. Je Node version e global `WebSocket` nai, shekhane `ws` package bhorai kore.

## Proxy diye lazy toiri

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

Duita shomossha shomadhan:

1. **Import er shomoy bonam use er shomoy.** `DATABASE_URL` na thakle `createDb()` throw kore. CI secret chara typecheck, lint ar test chalay (workflow er comment e bola, production build Vercel e hoy, secret shekhane). Prothom property access e client banale `@feeror/db` import kokhono crash kore na.
2. **Onek na, ekta pool.** Instance `globalThis` e rakha, tai development e hot reload protibar notun pool khole na.

`.bind(...)` jorui: `db.select` er moto method `this` use kore, bind na korle `this` hoto khali Proxy target.

## Onnano

```ts
return drizzle({ client: new Pool({ connectionString: url }), schema, casing: "snake_case" });
```

`casing: "snake_case"` er karone schema te camelCase key (`createdAt`), kintu column `created_at`. Package ta `drizzle-orm` ar ekta `Tx` type o re-export kore, tai app gulo `eq`, `sql`, `Tx` `@feeror/db` theke import kore, ar shob shomoy eki Drizzle version pay.
