---
title: "Cart: Context + localStorage"
summary: "Cart e shudhu slug, weight ar qty thake. Dam, naam ar stock limit protibar server data theke hishab hoy."
---

Cart holo `src/components/cart-provider.tsx` e ekta React Context. Kono cart table nai: guest shop ar COD te lage na.

## Ki save hoy

```ts
// src/components/cart-provider.tsx
export type CartItem = { slug: string; label: string; qty: number };
const STORAGE_KEY = "pz-cart-v1";
```

`localStorage` e jay shudhu `slug`, `label` (weight) ar `qty`. **Dam na.** Gotho shoptaher dam sale shesh hole bhul hobe, ar user nijeo edit korte pare.

## Line store hoy na, ber kora hoy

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

- `products` ashe shop layout theke: `getCartProducts()` (cached, server) client provider e prop hishebe jay. Cart er jonno ja lage shudhu tai (`slug, nameBn, variants, image, inStock`).
- `flatMap` e `[]` return korle line chupchap bad pore, jemon admin je product delete koreche.
- `qty` ke `maxQty` e clamp kora: stock count, 50 er beshi na.
- Shob `useMemo` er bhitore, items ba products bodlale tobei abar hishab.

## Storage theke hydrate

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

- Server e `localStorage` nai, tai prothom render e cart khali, mount er pore saved cart load. Hydration mismatch hoy na.
- `ready` flag ditiyo effect ke load er age saved cart er upor khali array likhte dey na.
- `try/catch` karon private mode ba bhora disk e throw korte pare.

## Chhoto touch

- Protita add e `bumpKey` bare, tai cart badge er animation abar chole.
- Fly-to-cart animation (`fly-to-cart.ts`) ar slide-in drawer (`cart-drawer.tsx`).
- Order successful hole `/order-success` `<ClearCart />` render kore, `ready` hole `clear()` call kore.

## Ekhane je helper

```ts
// src/lib/catalog.ts
export const effectivePrice = (variant: Variant) => variant.salePrice ?? variant.price;
export const isCounted = (v: Variant): v is Variant & { stock: number } => typeof v.stock === "number";
export const variantAvailable = (v: Variant) => !isCounted(v) || v.stock > 0;
export const maxQty = (v: Variant) => (isCounted(v) ? Math.min(50, Math.max(0, v.stock)) : 50);
```

Eki helper browser cart **ar** server checkout duijaygay chole, tai ki order kora jabe ta niye duipokkho ekmot.
