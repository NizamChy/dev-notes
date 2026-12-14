---
title: "Monorepo: workspaces, Turborepo ar package er shima"
summary: "Duita Next.js app kivabe build step chara TypeScript source package share kore."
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

- **npm workspaces** `@feeror/db`, `@feeror/core` egulo `node_modules` e link kore, tai app `@feeror/core` ke onno je kono package er motoi import kore.
- **Turborepo** protita package e task chalay, dependency order e (`"dependsOn": ["^build"]`), ar result cache kore. `npm run dev` duita app ekshathe chalu kore.

## Package raw TypeScript pathay

Package gulor kono build step nai. Tader `exports` shoja `.ts` file e point kore:

```json
// packages/core/package.json
"exports": {
  ".": "./src/index.ts",
  "./*": "./src/*.ts"
},
```

Next.js egulo app er ongsho hishebe compile kore:

```ts
// apps/web/next.config.ts
transpilePackages: ["@feeror/ui", "@feeror/core", "@feeror/db", "@feeror/auth"],
```

Keno: `dist/` folder bar bar build korte hoy na, ar `core` e ekta rule bodlale duita app e shathe shathe dekha jay.

## Pure bonam database module

`@feeror/core` e dui dhoroner module ache, index file e bola ache kon ta kon:

```ts
// packages/core/src/index.ts
// Pure helpers only. Import DB-backed modules from "@feeror/core/catalog", "@feeror/core/checkout", etc.
export * from "./bd-locations.ts";
export * from "./cart.ts";
export * from "./phone.ts";
export * from "./pricing.ts";
```

- `@feeror/core` → pure function (pricing, cart parse, phone, status rule). Je kono jaygay safe, unit test shohoj.
- `@feeror/core/checkout`, `/catalog`, `/admin` → database chhoy.

Ei bhag er karone je code e database lage na shekhane DB client dhoke na, ar test database chara chole.

## Duita app er jonno ekta env file

```ts
// apps/web/next.config.ts
// Load the monorepo root .env (DATABASE_URL, secrets) in addition to this app's .env.local.
config({ path: resolve(process.cwd(), "../../.env"), quiet: true });
```

Shared secret (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `REVALIDATE_SECRET`) root `.env` e; protita app er nijer value (`BETTER_AUTH_URL`, `STOREFRONT_URL`, `NEXT_PUBLIC_SITE_URL`) tar `.env.local` e.
