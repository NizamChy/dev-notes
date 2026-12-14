---
title: "Hono API: একটা app, দুটো entry point"
summary: "createApp(db, opts), middleware-এর order, module router, আর একই app কেন local-এ Node-এ আর Vercel-এ function হিসেবে চলে।"
---

```ts
// apps/api/src/app.ts
export function createApp(db: Db, opts: AppOptions) {
  const app = new Hono<AuthEnv>();
  if (opts.log) app.use(logger());
  app.use("*", cors({ origin: opts.corsOrigins ?? [], credentials: true }));

  app.get("/health", (c) => c.json({ ok: true }));
  app.on(["GET", "POST"], "/api/auth/*", (c) => opts.auth.auth.handler(c.req.raw));

  app.use("*", sessionLoader(opts.auth));
  app.route("/", adminRoutes(db, opts.auth, { protectedPhones: opts.protectedPhones ?? [] }));
  app.route("/", groceryRoutes(db));
  app.route("/", groceryOrderRoutes(db));
  ...
  app.notFound((c) => c.json({ success: false, message: "Not found" }, 404));
  app.onError((err, c) => {
    console.error(err);
    return c.json({ success: false, message: "Something went wrong" }, 500);
  });
  return app;
}
```

খেয়াল করার মতো:

- **Argument দিয়ে dependency injection।** `createApp` `db` আর auth object নেয়। Test-এ in-memory PGlite দেয়, production-এ Neon। Mock করার মতো global singleton নেই।
- **Order-এর দাম আছে।** `/health` আর Better Auth-এর `/api/auth/*` `sessionLoader`-এর **আগে** register করা, তাই এগুলোতে session lookup-এর খরচ নেই।
- **Module প্রতি একটা router** (`groceryRoutes`, `foodOrderRoutes`, `healthCareRoutes` ...), প্রতিটা `new Hono()`, `/`-এ mount করা। প্রতিটা file নিজের পুরোনো path prefix রাখে, যেমন `const P = "/client-app-api/v1/grocery"`।
- **এক রকম error**: সব failure `{ success: false, message }`, পুরোনো backend-এর মতোই। Stack trace log-এই থাকে।

## Zod দিয়ে validation

```ts
// apps/api/src/modules/store/grocery.ts
.post(`${P}/get-nearest-store`, zValidator("json", contract.nearbyStoresInput), async (c) => {
  const { districtId, shop_latitude: lat, shop_longitude: lng } = c.req.valid("json");
```

`@hono/zod-validator` handler চলার আগেই body/query check করে, আর `c.req.valid("json")` পুরো typed। Schema আসে `@notension/shared` থেকে, frontend-ও একই টা ব্যবহার করে।

## দুটো entry point

```ts
// apps/api/src/server.ts  (local: npm run dev -w api)
const { db, migrate } = await createDb({ url: env.DATABASE_URL, dataDir: env.PGLITE_DIR });
await migrate();
const app = createApp(db, { ...setup, log: true });
serve({ fetch: app.fetch, port: env.PORT }, ...);
```

```ts
// apps/api/src/vercel.ts  (bundled by esbuild into dist/vercel.js)
if (!env.DATABASE_URL) throw new Error("DATABASE_URL is required on Vercel");
const { db } = await createDb({ url: env.DATABASE_URL });
export default createApp(db, await authFromEnv(db, env));
```

Hono app আসলে শুধু একটা `fetch(request) → response` function, তাই একই app local-এ `@hono/node-server`-এ আর Vercel serverless function হিসেবে চলে। Serverless entry **কখনো migrate করে না**: migration আর seed build step-এ একবার হয়, প্রতিটা cold start-এ না।

## Env-ও validate হয়

```ts
// apps/api/src/env.ts
const schema = z.object({
  DATABASE_URL: z.string().url().optional(),
  PORT: z.coerce.number().int().positive().default(4000),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  ...
});
export const env = schema.parse(process.env);
```

ভুল env var থাকলে startup-এই পরিষ্কার message দিয়ে crash করে, পরে কোনো request-এর ভেতরে না।
