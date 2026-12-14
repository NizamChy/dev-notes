---
title: "Cart: Zustand, localStorage, hydration"
summary: "Login ছাড়াও cart থাকে, page reload এ হারায় না। Server render এর সাথে mismatch কীভাবে এড়ানো হয়।"
---

## Server state বনাম client state

| | Server state | Client state |
| --- | --- | --- |
| উদাহরণ | Event list, আমার booking | Cart, theme, modal খোলা কিনা |
| আসল copy | Database | Browser |
| Tool | TanStack Query | Zustand |

Cart DB তে না রেখে browser এ কেন? Guest ও cart এ জিনিস রাখতে পারে, প্রতিটা "+" এ API call লাগে না, আর order দেওয়ার আগে server সব কিছু আবার check করে (section 8)।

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
            .filter((l) => l.quantity > 0),          // 0 হলে line বাদ
        })),
      remove: (productId) => set((state) => ({ lines: state.lines.filter((l) => l.productId !== productId) })),
      clear: () => set({ lines: [] }),
    }),
    { name: "dce-cart", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);

export const cartTotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.priceCents * l.quantity, 0);
```

- `persist` middleware প্রতিটা change এ state `localStorage["dce-cart"]` এ লেখে, আর load এ পড়ে।
- `version: 1`: পরে `CartLine` এর গঠন বদলালে version বাড়িয়ে `migrate` দেওয়া যায়, পুরনো cart crash করবে না।
- State সব সময় নতুন object/array (`map`, `filter`, spread)। পুরনো array mutate করলে Zustand বুঝত না কিছু বদলেছে, আর UI update হতো না।
- Quantity stock আর 50 এর বেশি হয় না, কিন্তু এটা শুধু UX। আসল stock check server এ।

## Hydration mismatch

Server এ `localStorage` নেই, তাই server HTML এ cart **খালি** (0 item)। Browser এ Zustand localStorage থেকে **3 item** পড়ে। প্রথম render এ দুইটা আলাদা হলে React hydration error দেয় আর header এর cart badge লাফ দেয়।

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

`useSyncExternalStore` এর তৃতীয় argument (`getServerSnapshot`) server এ আর hydration এর সময় use হয়, তাই প্রথমে `false`, server এর সাথে মেলে। তারপর client snapshot `true` হয়, আর আসল count দেখায়। `useEffect(() => setMounted(true))` এর চেয়ে এটা পরিষ্কার, কারণ extra state আর effect লাগে না।

## Order এর পর

```ts
const placeOrder = useMutation({
  mutationFn: (values) => apiPost("/orders", { ...values, items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })) }),
  onSuccess: ({ order }) => { clear(); router.push(`/checkout/order/${order.id}`); },
});
```

শুধু `productId` আর `quantity` যায়। Cart এর `priceCents` শুধু দেখানোর জন্য।
