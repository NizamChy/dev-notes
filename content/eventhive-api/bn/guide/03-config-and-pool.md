---
title: "Config: env ও connection pool"
summary: "Fail-fast env check, আর pg Pool কেন লাগে।"
---

## env.ts

```ts
dotenv.config({ quiet: true });
const required = ["DATABASE_URL", "JWT_SECRET"] as const;
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}
```

Server start হওয়ার **শুরুতেই** check করা হয় দরকারি variable গুলো আছে কিনা। না থাকলে সাথে সাথে crash করে। এটা "fail fast": ভুল config নিয়ে server চলতে থাকলে পরে অদ্ভুত error আসত।

## db.ts: Pool

```ts
export const pool = new Pool({
  connectionString: env.databaseUrl,
  max: 10,                     // একসাথে সর্বোচ্চ 10 টা connection
  idleTimeoutMillis: 30_000,   // 30s idle থাকলে connection বন্ধ
  connectionTimeoutMillis: 10_000,
});
```

> **Pool কেন?** প্রতিবার নতুন DB connection খুলতে TCP handshake, SSL আর authentication লাগে, মানে অনেক খরচ। Pool কিছু connection খোলা রাখে। Request এলে একটা ধার নেয়, কাজ শেষ হলে ফেরত দেয় (reuse)। এতে request দ্রুত হয়, আর DB তে connection এর সংখ্যা নিয়ন্ত্রণে থাকে (DB এর connection limit আছে)।

`pool.query()` নিজে নিজেই connection নিয়ে কাজ শেষে ছেড়ে দেয়। কিন্তু transaction এর জন্য একটা নির্দিষ্ট connection দরকার, তাই সেখানে `pool.connect()` দিয়ে client নেয় (section 11 এ আছে)।
