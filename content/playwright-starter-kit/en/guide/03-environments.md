---
title: "Environments and a typed env object"
summary: "local / staging / ci presets, .env overrides via dotenv, and why only one file reads process.env."
---

`src/config/env.ts` is the **only file that reads `process.env`**. Everything else imports a typed `env` object.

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

## Priority order

1. A value already in `process.env` (your shell, or CI secrets/variables). dotenv does **not** overwrite these.
2. A value in `.env`.
3. The preset for `TEST_ENV` (`local`, `staging` or `ci`). If `TEST_ENV` is not set, it is `ci` when `CI` is set, otherwise `staging`.

A typo like `TEST_ENV=stagin` throws right away with a clear message, instead of quietly testing the wrong URL.

## The env object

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

- `str()` trims and treats an empty value as "not set", so `CUSTOMER_PASSWORD=` in `.env` falls back cleanly.
- `bool()` accepts `true`, `1` or `yes`.
- `as const` and a single object give autocomplete and stop typos like `process.env.BASE_ULR` from returning `undefined` somewhere deep in a test.

## Where secrets live

| Setting | Locally | On CI |
| --- | --- | --- |
| `BASE_URL`, `ADMIN_URL`, `CUSTOMER_EMAIL`, `ADMIN_EMAIL`, `USE_DEMO_LOGIN`, `PLACE_ORDERS` | `.env` | Repository **variables** |
| `CUSTOMER_PASSWORD`, `ADMIN_PASSWORD` | `.env` | Repository **secrets** |

`.env` and `.env.*` are git-ignored, except `.env.example`, which documents every setting with empty passwords. The saved login state in `.auth/` is git-ignored too.

## Auth file paths

```ts
// src/config/env.ts
export const authFile = {
  customer: path.resolve(__dirname, '../../.auth/customer.json'),
  admin: path.resolve(__dirname, '../../.auth/admin.json'),
} as const;
```

The setup project writes these files and the config/fixtures read them. Keeping the paths in one place means the writer and the reader can never disagree.
