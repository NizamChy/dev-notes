---
title: "The shared Zod contract"
summary: "packages/shared defines every response shape once; the API is tested against it and the web app validates real answers with it."
---

The frontend was built against the old backends' response shapes. When the new API took over, the risk was silent drift: one renamed field and a page shows `undefined`. The fix: write the shapes down **once**, as Zod schemas, and make both sides use them.

```ts
// packages/shared/src/contract/grocery.ts
// The grocery API as the web app reads it today (legacy field names). The API
// builds these shapes and tests validate every response against them, so a
// change to the contract shows up as a type error on both sides.
const id = z.string().regex(/^[0-9a-f]{24}$/, "24-char hex id");

export const groceryStore = z.object({
  _id: id,
  custom_store_id: z.string(),
  shop_name: z.string(),
  ...
  min_purchage_amount: z.number(),
  less_type: lessType,
});
export type GroceryStore = z.infer<typeof groceryStore>;
```

`packages/shared/src/index.ts` exports one namespace per module: `grocery`, `medicine`, `food`, `fashion`, `healthCare`, `allCare`, `customer`, `favourites`, `admin`.

## Three users of one schema

1. **API input** — `zValidator("json", contract.nearbyStoresInput)` rejects bad requests.
2. **API output** — handlers return `contract.Order` etc., so TypeScript complains if a field is missing.
3. **Web app** — every response is checked at runtime:

```ts
// apps/web/src/lib/api/validate.ts
export function validate<S extends z.ZodType>(schema: S, data: unknown, ctx: Context): z.infer<S> {
  const mode = ctx.mode ?? (process.env.NODE_ENV !== "production" && ctx.source === "live" ? "strict" : "warn");
  const result = schema.safeParse(data);
  if (result.success) return data as z.infer<S>;
  if (mode === "strict") throw new ContractError(ctx.endpoint, result.error.issues);
  ... console.warn once per endpoint
  return data as z.infer<S>;
}
```

- **Strict in development** on real API answers: a contract break throws `ContractError` immediately, so the developer sees it.
- **Warn in production**: a user should not get a broken page because one optional field changed. It logs once per endpoint and still returns the data.
- It is a *check*, not a transform: the original `data` is returned.

The typed request helpers use it:

```ts
// apps/web/src/lib/api/request.ts
export async function apiGet<S extends z.ZodType>(service: Service, path: string, schema: S, params?): Promise<z.infer<S>> {
  const response = await getApiClient(SERVICE_URLS[service]).get(path, { params });
  return validate(schema, response.data, { source: sourceOf(response.headers), endpoint: `GET ${service} ${path}` });
}
```

## Shared business rules, not just shapes

`packages/shared/src/pricing.ts` holds `orderTotals`, the delivery charge and discount rules. The checkout page shows them, and the API computes the stored order with **the same function**, so the number the customer sees is the number that gets saved.

## Parity tests

```ts
// apps/api/test/grocery.parity.test.ts
// The API must answer exactly like the web app's demo mode, which is what the
// frontend is built against. Each case sends the same request to both and
// compares the bodies; every API response is also checked against the shared
// contract.
```

The test imports the web app's demo routes, seeds an in-memory PGlite with the same data, sends the same request to both, and compares. If the API and demo mode disagree, CI fails.
