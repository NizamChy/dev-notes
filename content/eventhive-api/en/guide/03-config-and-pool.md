---
title: "Config: env & connection pool"
summary: "Fail-fast env check, and why you need a pg Pool."
---

## env.ts

```ts
dotenv.config({ quiet: true });
const required = ["DATABASE_URL", "JWT_SECRET"] as const;
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}
```

Right **at the start** of server startup, the code checks that the required variables exist. If one is missing, it crashes immediately. This is "fail fast": if the server kept running with a bad config, you would get strange errors later.

## db.ts: Pool

```ts
export const pool = new Pool({
  connectionString: env.databaseUrl,
  max: 10,                     // at most 10 connections at the same time
  idleTimeoutMillis: 30_000,   // close a connection after 30s idle
  connectionTimeoutMillis: 10_000,
});
```

> **Why a pool?** Opening a new DB connection every time needs a TCP handshake, SSL and authentication, which is expensive. A pool keeps a few connections open. When a request comes in, it borrows one and gives it back when the work is done (reuse). This makes requests fast and keeps the number of DB connections under control (the DB has a connection limit).

`pool.query()` takes a connection by itself and releases it when the work is done. But a transaction needs one specific connection, so there you get a client with `pool.connect()` (covered in section 11).
