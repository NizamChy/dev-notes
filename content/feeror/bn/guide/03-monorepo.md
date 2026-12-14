---
title: "Monorepo: workspaces, Turborepo আর package-এর সীমা"
summary: "দুইটা Next.js app কীভাবে build step ছাড়া TypeScript source package share করে।"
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

- **npm workspaces** `@feeror/db`, `@feeror/core` এগুলো `node_modules`-এ link করে, তাই app `@feeror/core`-কে অন্য যেকোনো package-এর মতোই import করে।
- **Turborepo** প্রতিটা package-এ task চালায়, dependency order-এ (`"dependsOn": ["^build"]`), আর result cache করে। `npm run dev` দুইটা app একসাথে চালু করে।

## Package raw TypeScript পাঠায়

Package গুলোর কোনো build step নেই। তাদের `exports` সোজা `.ts` file-এ point করে:

```json
// packages/core/package.json
"exports": {
  ".": "./src/index.ts",
  "./*": "./src/*.ts"
},
```

Next.js এগুলো app-এর অংশ হিসেবে compile করে:

```ts
// apps/web/next.config.ts
transpilePackages: ["@feeror/ui", "@feeror/core", "@feeror/db", "@feeror/auth"],
```

কেন: `dist/` folder বারবার build করতে হয় না, আর `core`-এ একটা rule বদলালে দুইটা app-এ সাথে সাথে দেখা যায়।

## Pure বনাম database module

`@feeror/core`-এ দুই ধরনের module আছে, index file-এ বলা আছে কোনটা কোনটা:

```ts
// packages/core/src/index.ts
// Pure helpers only. Import DB-backed modules from "@feeror/core/catalog", "@feeror/core/checkout", etc.
export * from "./bd-locations.ts";
export * from "./cart.ts";
export * from "./phone.ts";
export * from "./pricing.ts";
```

- `@feeror/core` → pure function (pricing, cart parse, phone, status rule)। যেকোনো জায়গায় safe, unit test সহজ।
- `@feeror/core/checkout`, `/catalog`, `/admin` → database ছোঁয়।

এই ভাগের কারণে যে code-এ database লাগে না সেখানে DB client ঢোকে না, আর test database ছাড়া চলে।

## দুইটা app-এর জন্য একটা env file

```ts
// apps/web/next.config.ts
// Load the monorepo root .env (DATABASE_URL, secrets) in addition to this app's .env.local.
config({ path: resolve(process.cwd(), "../../.env"), quiet: true });
```

Shared secret (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `REVALIDATE_SECRET`) root `.env`-এ; প্রতিটা app-এর নিজের value (`BETTER_AUTH_URL`, `STOREFRONT_URL`, `NEXT_PUBLIC_SITE_URL`) তার `.env.local`-এ।
