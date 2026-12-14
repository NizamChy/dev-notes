---
title: "Database client: Neon WebSocket pool আর lazy Proxy"
summary: "Pool driver কেন (transaction), আর client কেন প্রথম ব্যবহারের সময় তৈরি হয়।"
---

```ts
// packages/db/src/index.ts
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";

// The WebSocket driver supports interactive transactions (needed for checkout stock reservation).
if (typeof WebSocket === "undefined") neonConfig.webSocketConstructor = ws;
```

## HTTP driver না, WebSocket `Pool` কেন

Neon-এ দুইটা driver আছে:

- **HTTP** (`neon()`): প্রতিটা request-এ একটা query। দ্রুত, কিন্তু interactive transaction নেই (একই transaction-এ পড়া, JS-এ decide করা, তারপর লেখা যায় না)।
- **WebSocket** (`Pool`): আসল Postgres session, তাই `db.transaction(async (tx) => { ... })` কাজ করে।

Checkout-এ দ্বিতীয়টা লাগে: variant পড়া, row ধরে ধরে stock reserve করা, একটা fail হলে throw, আর সব rollback। যে Node version-এ global `WebSocket` নেই, সেখানে `ws` package পূরণ করে।

## Proxy দিয়ে lazy তৈরি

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

দুইটা সমস্যার সমাধান:

1. **Import-এর সময় বনাম use-এর সময়।** `DATABASE_URL` না থাকলে `createDb()` throw করে। CI secret ছাড়া typecheck, lint আর test চালায় (workflow-এর comment-এ বলা, production build Vercel-এ হয়, secret সেখানে)। প্রথম property access-এ client বানালে `@feeror/db` import কখনো crash করে না।
2. **অনেক না, একটা pool।** Instance `globalThis`-এ রাখা, তাই development-এ hot reload প্রতিবার নতুন pool খোলে না।

`.bind(...)` জরুরি: `db.select`-এর মতো method `this` ব্যবহার করে, bind না করলে `this` হতো খালি Proxy target।

## অন্যান্য

```ts
return drizzle({ client: new Pool({ connectionString: url }), schema, casing: "snake_case" });
```

`casing: "snake_case"`-এর কারণে schema-তে camelCase key (`createdAt`), কিন্তু column `created_at`। Package টা `drizzle-orm` আর একটা `Tx` type-ও re-export করে, তাই app গুলো `eq`, `sql`, `Tx` `@feeror/db` থেকে import করে, আর সবসময় একই Drizzle version পায়।
