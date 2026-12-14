---
title: "State: server data TanStack Query-তে, বাকিটা Zustand-এ"
summary: "Query key আর retry rule, persist সহ Zustand store, এক-store-এর cart, আর কারো cart না হারিয়ে save করা Redux data migrate করা।"
---

এই project-এর নিয়ম:

| State-এর ধরন | কোথায় | উদাহরণ |
| --- | --- | --- |
| Server-এ থাকা data | **TanStack Query** | store, item, order, doctor |
| শুধু এই browser-এ থাকা data | **Zustand** (+ `persist`) | cart, session, location, wishlist, theme |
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

- Key-এর শুরু service-এর নাম দিয়ে: `invalidateQueries({ queryKey: ["grocery"] })` সব grocery query refresh করে।
- Location **key-এর অংশ**, তাই district/position বদলালে নিজেই নতুন list fetch হয়।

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

`useState(() => new QueryClient())` tab প্রতি একবার client বানায়, প্রতিটা render-এ না (তাহলে cache ফেলে দিত)।

Detail page যাতে সাথে সাথে খোলে, তাই cache-এ আগে থেকে বসানো:

```ts
// apps/web/src/hooks/grocery/useGroceryItem.ts
export function seedGroceryItem(qc: QueryClient, storeId: string, item: GroceryItem): void {
  qc.setQueryData(queryKeys.grocery.item(storeId, item.productInfoTable), item);
```

## Zustand store

`src/stores/`: `cartStore`, `sessionStore`, `favouritesStore`, `wishlistStore`, `healthStore`, `preferencesStore`।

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

- Module প্রতি একটা cart (`grocery`, `food`, `medicine`), সাথে fashion bag যেখানে প্রতিটা line-এ size/colour।
- `partialize` শুধু data save করে, action function না।
- `skipHydration: true`: store নিজে নিজে localStorage পড়ে না। `StoreProvider` একটা `useEffect`-এ `hydrateStores()` call করে, তাই server/client hydration mismatch হয় না।
- `useModuleCart("grocery")` action গুলো একটা module-এ বেঁধে দেয়, তাই component module-এর নাম বার বার না লিখে `cart.add(item)` ডাকে।

## এক cart-এ এক store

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

একটা order একটা store-এ যায় (একটা delivery, একটা store-এর দাম)। অন্য store থেকে add করলে আগে জিজ্ঞেস করে, তারপর cart খালি করে।

## Cart না হারিয়ে Redux থেকে সরা

App আগে `redux-persist` দিয়ে `persist:root` key-তে state save করত। Redux সরালে ফিরে আসা প্রতিটা user-এর cart খালি হয়ে যেতে পারত। তাই:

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

- `legacyAwareStorage` নতুন key পড়ে; খালি হলে পুরোনো Redux data থেকে state বানায় (`cartFromLegacy`, `sessionFromLegacy`), পথে খারাপ line বাদ দেয়।
- সব store নতুন key-তে লেখা হয়ে গেলে পুরোনো key মুছে ফেলা হয়।
- এটা **কখনো reject করে না**: একটা store fail করলেও app render হয়, আর পুরোনো key পরের বারের জন্য থেকে যায়।
