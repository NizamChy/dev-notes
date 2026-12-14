---
title: "Environment আর একটা typed env object"
summary: "local / staging / ci preset, dotenv দিয়ে .env override, আর কেন শুধু একটা file process.env পড়ে।"
---

`src/config/env.ts` হলো **একমাত্র file যেটা `process.env` পড়ে**। বাকি সব একটা typed `env` object import করে।

```ts
// src/config/env.ts
dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

export type EnvName = 'local' | 'staging' | 'ci';

/** URL presets per environment. Anything set in .env / the shell overrides these. */
const presets: Record<EnvName, { baseURL: string; adminURL: string }> = {
  local: { baseURL: 'http://localhost:3000', adminURL: 'http://localhost:3001' },
  staging: { /* demo URLs */ },
  ci: { /* demo URLs */ },
};

function envName(): EnvName {
  const raw = (process.env.TEST_ENV ?? (process.env.CI ? 'ci' : 'staging')).toLowerCase();
  if (raw === 'local' || raw === 'staging' || raw === 'ci') return raw;
  throw new Error(`Unknown TEST_ENV "${raw}". Use local, staging or ci.`);
}
```

## কোনটা আগে

1. `process.env` এ আগে থেকেই থাকা value (তোমার shell, বা CI secret/variable)। dotenv এগুলো **overwrite করে না**।
2. `.env` এর value।
3. `TEST_ENV` এর preset (`local`, `staging` বা `ci`)। `TEST_ENV` না থাকলে, `CI` set থাকলে `ci`, না হলে `staging`।

`TEST_ENV=stagin` এর মতো typo সাথে সাথে পরিষ্কার message দিয়ে throw করে, চুপচাপ ভুল URL test করে না।

## env object

```ts
// src/config/env.ts
export const env = {
  name,
  isCI: !!process.env.CI,
  baseURL: str('BASE_URL', preset.baseURL),
  adminURL: str('ADMIN_URL', preset.adminURL),
  customer: { email: str('CUSTOMER_EMAIL', /* demo default */), password: str('CUSTOMER_PASSWORD') },
  admin: { email: str('ADMIN_EMAIL', /* demo default */), password: str('ADMIN_PASSWORD') },
  useDemoLogin: bool('USE_DEMO_LOGIN', true),
  placeOrders: bool('PLACE_ORDERS', true),
} as const;
```

- `str()` trim করে আর খালি value কে "set করা নেই" ধরে, তাই `.env` এ `CUSTOMER_PASSWORD=` থাকলেও ঠিকমতো fallback হয়।
- `bool()` `true`, `1` বা `yes` মানে।
- `as const` আর একটা object autocomplete দেয়, আর `process.env.BASE_ULR` এর মতো typo test এর গভীরে `undefined` হয়ে লুকিয়ে থাকে না।

## Secret কোথায় থাকে

| Setting | Local এ | CI তে |
| --- | --- | --- |
| `BASE_URL`, `ADMIN_URL`, `CUSTOMER_EMAIL`, `ADMIN_EMAIL`, `USE_DEMO_LOGIN`, `PLACE_ORDERS` | `.env` | Repository **variable** |
| `CUSTOMER_PASSWORD`, `ADMIN_PASSWORD` | `.env` | Repository **secret** |

`.env` আর `.env.*` git-ignored, শুধু `.env.example` ছাড়া। ওটা খালি password সহ প্রতিটা setting document করে। `.auth/` এর save করা login state ও git-ignored।

## Auth file এর path

```ts
// src/config/env.ts
export const authFile = {
  customer: path.resolve(__dirname, '../../.auth/customer.json'),
  admin: path.resolve(__dirname, '../../.auth/admin.json'),
} as const;
```

Setup project এগুলো লেখে, config/fixture এগুলো পড়ে। Path এক জায়গায় থাকলে যে লেখে আর যে পড়ে, তারা কখনো আলাদা path ধরবে না।
