---
title: "The Hono API: one app, two entry points"
summary: "createApp(db, opts), middleware order, module routers, and why the same app runs on Node locally and as a Vercel function."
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

Points worth noticing:

- **Dependency injection by argument.** `createApp` takes the `db` and the auth object. Tests pass an in-memory PGlite database; production passes Neon. No global singletons to mock.
- **Order matters.** `/health` and Better Auth's `/api/auth/*` are registered *before* `sessionLoader`, so they don't pay for a session lookup.
- **One router per module** (`groceryRoutes`, `foodOrderRoutes`, `healthCareRoutes` ...), each a `new Hono()` mounted at `/`. Each file owns its full legacy path prefix, e.g. `const P = "/client-app-api/v1/grocery"`.
- **Uniform errors**: every failure is `{ success: false, message }`, matching what the old backends returned. Stack traces stay in the log.

## Validation with Zod

```ts
// apps/api/src/modules/store/grocery.ts
.post(`${P}/get-nearest-store`, zValidator("json", contract.nearbyStoresInput), async (c) => {
  const { districtId, shop_latitude: lat, shop_longitude: lng } = c.req.valid("json");
```

`@hono/zod-validator` checks the body/query before the handler runs, and `c.req.valid("json")` is fully typed. The schema comes from `@notension/shared`, the same one the frontend uses.

## Two entry points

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

Hono apps are just a `fetch(request) → response` function, so the same app runs under `@hono/node-server` locally and as a Vercel serverless function. The serverless entry **never migrates**: migrations and seeding happen once in the build step, not on every cold start.

## Env is validated too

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

A wrong env var crashes at startup with a clear message instead of failing later inside a request.
