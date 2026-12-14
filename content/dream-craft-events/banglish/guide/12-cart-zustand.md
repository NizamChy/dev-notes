---
title: "Cart: Zustand, localStorage, hydration"
summary: "Login chara o cart thake, page reload e harae na. Server render er shathe mismatch kivabe edano hoy."
---

## Server state bonam client state

| | Server state | Client state |
| --- | --- | --- |
| Udahoron | Event list, amar booking | Cart, theme, modal khola kina |
| Asol copy | Database | Browser |
| Tool | TanStack Query | Zustand |

Cart DB te na rekhe browser e keno? Guest o cart e jinish rakhte pare, protita "+" e API call lage na, ar order dewar age server shob kichu abar check kore (section 8).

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
            .filter((l) => l.quantity > 0),          // 0 hole line bad
        })),
      remove: (productId) => set((state) => ({ lines: state.lines.filter((l) => l.productId !== productId) })),
      clear: () => set({ lines: [] }),
    }),
    { name: "dce-cart", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);

export const cartTotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.priceCents * l.quantity, 0);
```

- `persist` middleware protita change e state `localStorage["dce-cart"]` e lekhe, ar load e pore.
- `version: 1`: pore `CartLine` er gothon bodlale version bariye `migrate` dewa jay, purono cart crash korbe na.
- State shob shomoy notun object/array (`map`, `filter`, spread). Purono array mutate korle Zustand bujhto na kichu bodleche, ar UI update hoto na.
- Quantity stock ar 50 er beshi hoy na, kintu eta shudhu UX. Asol stock check server e.

## Hydration mismatch

Server e `localStorage` nai, tai server HTML e cart **khali** (0 item). Browser e Zustand localStorage theke **3 item** pore. Prothom render e duita alada hole React hydration error dey ar header er cart badge laph dey.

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

`useSyncExternalStore` er tritiyo argument (`getServerSnapshot`) server e ar hydration er shomoy use hoy, tai prothome `false`, server er shathe mile. Tarpor client snapshot `true` hoy, ar asol count dekhay. `useEffect(() => setMounted(true))` er cheye eta porishkar, karon extra state ar effect lage na.

## Order er por

```ts
const placeOrder = useMutation({
  mutationFn: (values) => apiPost("/orders", { ...values, items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })) }),
  onSuccess: ({ order }) => { clear(); router.push(`/checkout/order/${order.id}`); },
});
```

Shudhu `productId` ar `quantity` jay. Cart er `priceCents` shudhu dekhanor jonno.
