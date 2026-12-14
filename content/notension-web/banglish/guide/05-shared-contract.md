---
title: "Shared Zod contract"
summary: "packages/shared e protita response er shape ekbar lekha; API er test eta diye hoy ar web app real answer eta diye check kore."
---

Frontend purono backend er response shape dekhe banano. Notun API ashar por bhoy chilo chupchap mil harano: ekta field er nam bodlale page e `undefined` dekhabe. Shomadhan: shape gula **ekbar** Zod schema hisebe lekho, ar duijonke eta use korte bolo.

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

`packages/shared/src/index.ts` protita module er jonno ekta namespace export kore: `grocery`, `medicine`, `food`, `fashion`, `healthCare`, `allCare`, `customer`, `favourites`, `admin`.

## Ek schema, tin jaygay

1. **API input** — `zValidator("json", contract.nearbyStoresInput)` kharap request ferot dey.
2. **API output** — handler `contract.Order` ityadi return kore, field missing hole TypeScript chillay.
3. **Web app** — protita response runtime e check hoy:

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

- Real API answer e **development e strict**: contract bhangle shathe shathe `ContractError` throw, developer dekhte pay.
- **Production e warn**: ekta optional field bodlanor jonno user bhanga page pabe na. Endpoint proti ekbar log kore, data ferot dey.
- Eta ekta *check*, transform na: original `data` i ferot jay.

Typed request helper gula eta use kore:

```ts
// apps/web/src/lib/api/request.ts
export async function apiGet<S extends z.ZodType>(service: Service, path: string, schema: S, params?): Promise<z.infer<S>> {
  const response = await getApiClient(SERVICE_URLS[service]).get(path, { params });
  return validate(schema, response.data, { source: sourceOf(response.headers), endpoint: `GET ${service} ${path}` });
}
```

## Shudhu shape na, business rule o shared

`packages/shared/src/pricing.ts` e ache `orderTotals`, delivery charge ar discount er rule. Checkout page eta dekhay, ar API **eki function** diye order er dam hishab kore save kore, tai customer je number dekhe, shetai save hoy.

## Parity test

```ts
// apps/api/test/grocery.parity.test.ts
// The API must answer exactly like the web app's demo mode, which is what the
// frontend is built against. Each case sends the same request to both and
// compares the bodies; every API response is also checked against the shared
// contract.
```

Test ta web app er demo route import kore, in-memory PGlite e eki data seed kore, duijonke eki request pathay, ar milay. API ar demo mode na mille CI fail kore.
