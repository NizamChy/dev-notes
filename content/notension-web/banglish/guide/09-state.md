---
title: "State: server data TanStack Query te, baki ta Zustand e"
summary: "Query key ar retry rule, persist shoho Zustand store, ek-store er cart, ar karo cart na hariye save kora Redux data migrate kora."
---

Ei project er niyom:

| State er dhoron | Kothay | Udahoron |
| --- | --- | --- |
| Server e thaka data | **TanStack Query** | store, item, order, doctor |
| Shudhu ei browser e thaka data | **Zustand** (+ `persist`) | cart, session, location, wishlist, theme |
| Form field | **React Hook Form + Zod** | checkout, profile, admin form |

## TanStack Query

```ts
// apps/web/src/lib/api/queryKeys.ts
export const queryKeys = {
  grocery: {
    all: () => ["grocery"] as const,
    nearest: (districtId: string, lat: string, lng: string) =>
      ["grocery", "nearest", districtId, lat, lng] as const,
    orders: (customerId: string) => ["grocery", "orders", customerId] as const,
    ...
```

- Key er shuru service er nam diye: `invalidateQueries({ queryKey: ["grocery"] })` shob grocery query refresh kore.
- Location **key er ongsho**, tai district/position bodlale nijei notun list fetch hoy.

```tsx
// apps/web/src/components/shared/Providers/QueryProvider.tsx
// Retry network / server errors, but not 4xx: a missing shop or product
// won't appear on a retry, and retrying delays the "not found" page.
const retry = (failureCount: number, error: unknown) => {
  const status = (error as { response?: { status?: number } } | null)?.response?.status;
  if (status !== undefined && status >= 400 && status < 500) return false;
  return failureCount < 3;
};
const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry } } }));
```

`useState(() => new QueryClient())` tab proti ekbar client banay, protita render e na (tahole cache fele dito).

Detail page jate shathe shathe khole, tai cache e age theke boshano:

```ts
// apps/web/src/hooks/grocery/useGroceryItem.ts
export function seedGroceryItem(qc: QueryClient, storeId: string, item: GroceryItem): void {
  qc.setQueryData(queryKeys.grocery.item(storeId, item.productInfoTable), item);
```

## Zustand store

`src/stores/`: `cartStore`, `sessionStore`, `favouritesStore`, `wishlistStore`, `healthStore`, `preferencesStore`.

```ts
// apps/web/src/stores/cartStore.ts
export const useCartStore = create<CartState & CartActions>()(
  persist(
    (set) => ({ ...initialCartState, add: (m, item) => set(...), ... }),
    {
      name: "notension-cart",
      version: 1,
      skipHydration: true,
      storage: legacyAwareStorage<CartState>("notension-cart", 1, cartFromLegacy),
      partialize: (s): CartState => ({ grocery: s.grocery, food: s.food, medicine: s.medicine, fashion: s.fashion }),
    },
  ),
);
```

- Module proti ekta cart (`grocery`, `food`, `medicine`), shathe fashion bag jekhane protita line e size/colour.
- `partialize` shudhu data save kore, action function na.
- `skipHydration: true`: store nije nije localStorage pore na. `StoreProvider` ekta `useEffect` e `hydrateStores()` call kore, tai server/client hydration mismatch hoy na.
- `useModuleCart("grocery")` action gula ekta module e bendhe dey, tai component module er nam bar bar na likhe `cart.add(item)` dake.

## Ek cart e ek store

```ts
// apps/web/src/hooks/grocery/useGroceryCart.ts
if (cartStore?._id && cartStore._id !== visitedStore?._id) {
  requestStoreSwitch({
    fromStore: cartStore.shop_name, toStore: visitedStore?.shop_name,
    onConfirm: () => { cart.clear(); saveStoreAndProduct(product); },
  });
  return false;
}
```

Ekta order ekta store e jay (ekta delivery, ekta store er dam). Onno store theke add korle age jiggesh kore, tarpor cart khali kore.

## Cart na hariye Redux theke shora

App age `redux-persist` diye `persist:root` key te state save korto. Redux sorale fire asha protita user er cart khali hoye jete parto. Tai:

```ts
// apps/web/src/stores/hydrate.ts
const needsWrite = stores.map((s) => !hasOwnValue(s));
await Promise.all(stores.map((s) => s.persist.rehydrate()));
stores.forEach((s, i) => {
  // An empty setState runs the persist middleware's write.
  if (needsWrite[i]) s.setState({});
});
removeLegacyData();
```

- `legacyAwareStorage` notun key pore; khali hole purono Redux data theke state banay (`cartFromLegacy`, `sessionFromLegacy`), pothe kharap line bad dey.
- Shob store notun key te lekha hoye gele purono key muche fela hoy.
- Eta **kokhono reject kore na**: ekta store fail korleo app render hoy, ar purono key porer bar er jonno theke jay.
