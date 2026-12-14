---
title: "State: TanStack Query for server data, Zustand for the rest"
summary: "Query keys and a retry rule, Zustand stores with persist, a one-store cart, and how saved Redux data was migrated without losing anyone's cart."
---

The rule of thumb used in this project:

| Kind of state | Where | Example |
| --- | --- | --- |
| Data that lives on the server | **TanStack Query** | stores, items, orders, doctors |
| Data that only lives in this browser | **Zustand** (+ `persist`) | cart, session, location, wishlist, theme |
| Form fields | **React Hook Form + Zod** | checkout, profile, admin forms |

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

- Keys rooted at the service name: `invalidateQueries({ queryKey: ["grocery"] })` refreshes every grocery query.
- The location is **part of the key**, so changing district/position automatically fetches a new list.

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

`useState(() => new QueryClient())` creates the client once per tab, not on every render (which would throw away the cache).

Seeding the cache so a detail page opens instantly:

```ts
// apps/web/src/hooks/grocery/useGroceryItem.ts
export function seedGroceryItem(qc: QueryClient, storeId: string, item: GroceryItem): void {
  qc.setQueryData(queryKeys.grocery.item(storeId, item.productInfoTable), item);
```

## Zustand stores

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

- One cart per module (`grocery`, `food`, `medicine`) plus a fashion bag with size/colour per line.
- `partialize` saves only data, not the action functions.
- `skipHydration: true`: the store does not read localStorage on its own. `StoreProvider` calls `hydrateStores()` in a `useEffect`, which avoids server/client hydration mismatches.
- `useModuleCart("grocery")` binds the actions to one module, so components call `cart.add(item)` without repeating the module name.

## One store per cart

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

An order goes to one store (one delivery, one store's prices). Adding from a different store asks first, then clears the cart.

## Migrating from Redux without losing carts

The app used to save state with `redux-persist` under the `persist:root` key. Removing Redux could have emptied every returning user's cart. Instead:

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

- `legacyAwareStorage` reads the new key; if empty, it builds the state from the old Redux data (`cartFromLegacy`, `sessionFromLegacy`), cleaning bad lines on the way.
- After every store has been written under its new key, the old keys are deleted.
- It **never rejects**: if one store fails, the app still renders and the old keys stay for next time.
