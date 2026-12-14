---
title: "The cart: Context + localStorage"
summary: "The cart stores only slug, weight and quantity. Prices, names and stock limits are worked out from server data every render."
---

The cart is a React Context in `src/components/cart-provider.tsx`. There is no cart table: a guest shop with COD doesn't need one.

## What is stored

```ts
// src/components/cart-provider.tsx
export type CartItem = { slug: string; label: string; qty: number };
const STORAGE_KEY = "pz-cart-v1";
```

Only `slug`, `label` (the weight) and `qty` go to `localStorage`. **No price.** A price saved last week would be wrong after a sale ends, and a user could edit it.

## Lines are derived, not stored

```ts
// src/components/cart-provider.tsx
const lines: CartLine[] = items.flatMap((item) => {
  // Lines whose product was removed, hidden or sold out drop out of the cart.
  const product = products.find((p) => p.slug === item.slug);
  const variant = product?.variants.find((v) => v.label === item.label);
  if (!product || !variant || !isInStock(product) || !variantAvailable(variant)) return [];
  const unitPrice = effectivePrice(variant);
  // Never more than what is left in stock.
  const max = maxQty(variant);
  const qty = Math.min(item.qty, max);
  return [{ ...item, qty, max, nameBn: product.nameBn, image: productImage(product), unitPrice, lineTotal: unitPrice * qty }];
});
```

- `products` comes from the shop layout: `getCartProducts()` (cached, server) is passed as a prop to the client provider. Only the fields the cart needs are sent (`slug, nameBn, variants, image, inStock`).
- `flatMap` returning `[]` drops a line quietly, e.g. a product the admin deleted.
- `qty` is clamped to `maxQty`: the stock count, capped at 50.
- Everything is inside `useMemo`, so it only recomputes when items or products change.

## Hydration from storage

```ts
useEffect(() => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setItems(JSON.parse(saved));
  } catch {
    // storage unavailable: start with an empty cart
  }
  setReady(true);
}, []);
```

- The server has no `localStorage`, so the first render is an empty cart and the saved cart loads after mount. This avoids a hydration mismatch.
- `ready` stops the second effect from writing an empty array over the saved cart before it is loaded.
- `try/catch` because private mode or a full disk can throw.

## Small touches

- `bumpKey` increments on every add, so the cart badge animation replays.
- A fly-to-cart animation (`fly-to-cart.ts`) and a slide-in drawer (`cart-drawer.tsx`).
- After a successful order, `/order-success` renders `<ClearCart />`, which calls `clear()` once `ready` is true.

## Helpers used here

```ts
// src/lib/catalog.ts
export const effectivePrice = (variant: Variant) => variant.salePrice ?? variant.price;
export const isCounted = (v: Variant): v is Variant & { stock: number } => typeof v.stock === "number";
export const variantAvailable = (v: Variant) => !isCounted(v) || v.stock > 0;
export const maxQty = (v: Variant) => (isCounted(v) ? Math.min(50, Math.max(0, v.stock)) : 50);
```

The same helpers run in the browser cart **and** in the server checkout, so both sides agree on what is orderable.
