---
title: "Shared Zod contract"
summary: "packages/shared-এ প্রতিটা response-এর shape একবার লেখা; API-র test এটা দিয়ে হয় আর web app real answer এটা দিয়ে check করে।"
---

Frontend পুরোনো backend-এর response shape দেখে বানানো। নতুন API আসার পর ভয় ছিল চুপচাপ মিল হারানো: একটা field-এর নাম বদলালে page-এ `undefined` দেখাবে। সমাধান: shape গুলো **একবার** Zod schema হিসেবে লেখো, আর দুজনকে এটা ব্যবহার করতে বলো।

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

`packages/shared/src/index.ts` প্রতিটা module-এর জন্য একটা namespace export করে: `grocery`, `medicine`, `food`, `fashion`, `healthCare`, `allCare`, `customer`, `favourites`, `admin`।

## এক schema, তিন জায়গায়

1. **API input**: `zValidator("json", contract.nearbyStoresInput)` খারাপ request ফেরত দেয়।
2. **API output**: handler `contract.Order` ইত্যাদি return করে, field missing হলে TypeScript আপত্তি করে।
3. **Web app**: প্রতিটা response runtime-এ check হয়:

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

- Real API answer-এ **development-এ strict**: contract ভাঙলে সাথে সাথে `ContractError` throw, developer দেখতে পায়।
- **Production-এ warn**: একটা optional field বদলানোর জন্য user ভাঙা page পাবে না। Endpoint প্রতি একবার log করে, data ফেরত দেয়।
- এটা একটা *check*, transform না: original `data`-ই ফেরত যায়।

Typed request helper গুলো এটা ব্যবহার করে:

```ts
// apps/web/src/lib/api/request.ts
export async function apiGet<S extends z.ZodType>(service: Service, path: string, schema: S, params?): Promise<z.infer<S>> {
  const response = await getApiClient(SERVICE_URLS[service]).get(path, { params });
  return validate(schema, response.data, { source: sourceOf(response.headers), endpoint: `GET ${service} ${path}` });
}
```

## শুধু shape না, business rule-ও shared

`packages/shared/src/pricing.ts`-এ আছে `orderTotals`, delivery charge আর discount-এর rule। Checkout page এটা দেখায়, আর API **একই function** দিয়ে order-এর দাম হিসাব করে save করে, তাই customer যে number দেখে, সেটাই save হয়।

## Parity test

```ts
// apps/api/test/grocery.parity.test.ts
// The API must answer exactly like the web app's demo mode, which is what the
// frontend is built against. Each case sends the same request to both and
// compares the bodies; every API response is also checked against the shared
// contract.
```

Test টা web app-এর demo route import করে, in-memory PGlite-এ একই data seed করে, দুজনকে একই request পাঠায়, আর মেলায়। API আর demo mode না মিললে CI fail করে।
