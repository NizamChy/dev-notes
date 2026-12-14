---
title: "The monorepo: workspaces, Turborepo and package boundaries"
summary: "How two Next.js apps share TypeScript source packages without a build step."
---

## npm workspaces + Turborepo

```json
// package.json
"workspaces": [
  "apps/*",
  "packages/*"
],
"scripts": {
  "dev": "turbo run dev",
  "build": "turbo run build",
  "typecheck": "turbo run typecheck",
  "test": "turbo run test",
```

- **npm workspaces** link `@feeror/db`, `@feeror/core` and friends into `node_modules`, so an app imports `@feeror/core` like any package.
- **Turborepo** runs a task in every package, in dependency order (`"dependsOn": ["^build"]`), and caches results. `npm run dev` starts both apps at once.

## Packages ship raw TypeScript

The packages have no build step. Their `exports` point straight at `.ts` files:

```json
// packages/core/package.json
"exports": {
  ".": "./src/index.ts",
  "./*": "./src/*.ts"
},
```

Next.js compiles them as part of the app:

```ts
// apps/web/next.config.ts
transpilePackages: ["@feeror/ui", "@feeror/core", "@feeror/db", "@feeror/auth"],
```

Why: no `dist/` folders to rebuild, and editing a rule in `core` shows up in both apps immediately.

## Pure vs database modules

`@feeror/core` has two kinds of modules, and the index file says which is which:

```ts
// packages/core/src/index.ts
// Pure helpers only. Import DB-backed modules from "@feeror/core/catalog", "@feeror/core/checkout", etc.
export * from "./bd-locations.ts";
export * from "./cart.ts";
export * from "./phone.ts";
export * from "./pricing.ts";
```

- `@feeror/core` → pure functions (pricing, cart parsing, phone, status rules). Safe anywhere, easy to unit test.
- `@feeror/core/checkout`, `/catalog`, `/admin` → touch the database.

This split keeps the database client out of code that does not need it, and lets the tests run without a database.

## One env file for both apps

```ts
// apps/web/next.config.ts
// Load the monorepo root .env (DATABASE_URL, secrets) in addition to this app's .env.local.
config({ path: resolve(process.cwd(), "../../.env"), quiet: true });
```

Shared secrets (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `REVALIDATE_SECRET`) live in the root `.env`; per-app values (`BETTER_AUTH_URL`, `STOREFRONT_URL`, `NEXT_PUBLIC_SITE_URL`) in each app's `.env.local`.
