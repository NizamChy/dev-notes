---
title: "Environment ar ekta typed env object"
summary: "local / staging / ci preset, dotenv diye .env override, ar keno shudhu ekta file process.env pore."
---

`src/config/env.ts` holo **ekmatro file je `process.env` pore**. Baki shob ekta typed `env` object import kore.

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

## Kon ta age

1. `process.env` e age thekei thaka value (tomar shell, ba CI secret/variable). dotenv egulo **overwrite kore na**.
2. `.env` er value.
3. `TEST_ENV` er preset (`local`, `staging` ba `ci`). `TEST_ENV` na thakle, `CI` set thakle `ci`, na hole `staging`.

`TEST_ENV=stagin` er moto typo shathe shathe clear message diye throw kore, chupchap bhul URL test kore na.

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

- `str()` trim kore ar khali value ke "set kora nei" dhore, tai `.env` e `CUSTOMER_PASSWORD=` thakleo thik moto fallback hoy.
- `bool()` `true`, `1` ba `yes` mane.
- `as const` ar ekta object autocomplete dey, ar `process.env.BASE_ULR` er moto typo test er gobhire `undefined` hoye lukiye thake na.

## Secret kothay thake

| Setting | Local e | CI te |
| --- | --- | --- |
| `BASE_URL`, `ADMIN_URL`, `CUSTOMER_EMAIL`, `ADMIN_EMAIL`, `USE_DEMO_LOGIN`, `PLACE_ORDERS` | `.env` | Repository **variable** |
| `CUSTOMER_PASSWORD`, `ADMIN_PASSWORD` | `.env` | Repository **secret** |

`.env` ar `.env.*` git-ignored, shudhu `.env.example` chara. Oita khali password shoho protiti setting document kore. `.auth/` er save kora login state o git-ignored.

## Auth file er path

```ts
// src/config/env.ts
export const authFile = {
  customer: path.resolve(__dirname, '../../.auth/customer.json'),
  admin: path.resolve(__dirname, '../../.auth/admin.json'),
} as const;
```

Setup project egulo likhe, config/fixture egulo pore. Path ek jaygay thakle je likhe ar je pore, tara kokhono alada path dhorbe na.
