---
title: "Hono API: ekta app, duita entry point"
summary: "createApp(db, opts), middleware er order, module router, ar eki app keno local e Node e ar Vercel e function hishebe chole."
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

Kheyal korar moto:

- **Argument diye dependency injection.** `createApp` `db` ar auth object ney. Test e in-memory PGlite dey, production e Neon. Mock korar moto global singleton nai.
- **Order er dam ache.** `/health` ar Better Auth er `/api/auth/*` `sessionLoader` er **age** register kora, tai egulo te session lookup er khoroch nai.
- **Module proti ekta router** (`groceryRoutes`, `foodOrderRoutes`, `healthCareRoutes` ...), protita `new Hono()`, `/` e mount kora. Protita file nijer purono path prefix rakhe, jemon `const P = "/client-app-api/v1/grocery"`.
- **Ek rokom error**: shob failure `{ success: false, message }`, purono backend er motoi. Stack trace log ei thake.

## Zod diye validation

```ts
// apps/api/src/modules/store/grocery.ts
.post(`${P}/get-nearest-store`, zValidator("json", contract.nearbyStoresInput), async (c) => {
  const { districtId, shop_latitude: lat, shop_longitude: lng } = c.req.valid("json");
```

`@hono/zod-validator` handler cholar agei body/query check kore, ar `c.req.valid("json")` puro typed. Schema ashe `@notension/shared` theke, frontend o eki ta use kore.

## Duita entry point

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

Hono app ashole shudhu ekta `fetch(request) → response` function, tai eki app local e `@hono/node-server` e ar Vercel serverless function hisebe chole. Serverless entry **kokhono migrate kore na**: migration ar seed build step e ekbar hoy, protita cold start e na.

## Env o validate hoy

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

Bhul env var thakle startup ei clear message diye crash kore, pore kono request er bhitore na.
