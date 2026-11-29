---
title: "Config: env & connection pool"
summary: "Fail-fast env check, ar pg Pool keno lage."
---

## env.ts

```ts
dotenv.config({ quiet: true });
const required = ["DATABASE_URL", "JWT_SECRET"] as const;
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}
```

Server start howar **shuru tei** check kora hoy dorkari variable gulo ache kina. Na thakle shathe shathe crash kore. Eta "fail fast": bhul config niye server cholte thakle pore odbhut error ashto.

## db.ts: Pool

```ts
export const pool = new Pool({
  connectionString: env.databaseUrl,
  max: 10,                     // ek shathe sorbochcho 10 ta connection
  idleTimeoutMillis: 30_000,   // 30s idle thakle connection bondho
  connectionTimeoutMillis: 10_000,
});
```

> **Pool keno?** Prottekbar notun DB connection kholte TCP handshake, SSL ar authentication lage, mane onek khoroch. Pool kichu connection khola rakhe. Request ashle ekta dhar ney, kaj sesh hole ferot dey (reuse). Ete request fast hoy, ar DB te connection er shonkhya control e thake (DB er connection limit ache).

`pool.query()` nije nije connection niye kaj sesh e chere dey. Kintu transaction er jonno ekta specific connection dorkar, tai sekhane `pool.connect()` diye client ney (section 11 e ache).
