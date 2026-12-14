---
title: "Cart: Zustand, localStorage, hydration"
summary: "The cart works without login and isn't lost on page reload. How a mismatch with the server render is avoided."
---

## Server state vs client state

| | Server state | Client state |
| --- | --- | --- |
| Example | Event list, my bookings | Cart, theme, whether a modal is open |
| Source of truth | Database | Browser |
| Tool | TanStack Query | Zustand |

Why keep the cart in the browser and not in the DB? Guests can add items to the cart too, every "+" doesn't need an API call, and the server checks everything again before the order is placed (section 8).

## Store

```ts
export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (product, quantity = 1) => set((state) => { ... }),
      setQuantity: (productId, quantity) =>
        set((state) => ({
          lines: state.lines
            .map((l) => (l.productId === productId ? { ...l, quantity: Math.max(0, Math.min(quantity, l.stock, MAX_PER_LINE)) } : l))
            .filter((l) => l.quantity > 0),          // drop the line if it's 0
        })),
      remove: (productId) => set((state) => ({ lines: state.lines.filter((l) => l.productId !== productId) })),
      clear: () => set({ lines: [] }),
    }),
    { name: "dce-cart", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);

export const cartTotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.priceCents * l.quantity, 0);
```

- The `persist` middleware writes the state to `localStorage["dce-cart"]` on every change, and reads it on load.
- `version: 1`: if the shape of `CartLine` changes later, you can bump the version and add a `migrate`, so an old cart won't crash.
- State is always a new object/array (`map`, `filter`, spread). If you mutated the old array, Zustand wouldn't know anything changed, and the UI wouldn't update.
- Quantity can't go above the stock or 50, but this is only UX. The real stock check is on the server.

## Hydration mismatch

The server has no `localStorage`, so in the server HTML the cart is **empty** (0 items). In the browser, Zustand reads **3 items** from localStorage. If the two differ on the first render, React throws a hydration error and the cart badge in the header jumps.

```ts
const subscribe = () => () => {};

export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
  //                                     client       server + hydration
}
```

```tsx
const hydrated = useHydrated();
return <Badge>{hydrated ? cartCount(lines) : 0}</Badge>;
```

The third argument of `useSyncExternalStore` (`getServerSnapshot`) is used on the server and during hydration, so at first it's `false`, matching the server. Then the client snapshot becomes `true` and the real count shows. This is cleaner than `useEffect(() => setMounted(true))`, because it needs no extra state or effect.

## After the order

```ts
const placeOrder = useMutation({
  mutationFn: (values) => apiPost("/orders", { ...values, items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })) }),
  onSuccess: ({ order }) => { clear(); router.push(`/checkout/order/${order.id}`); },
});
```

Only `productId` and `quantity` are sent. The cart's `priceCents` is only for display.
