---
title: "Cart: Context + localStorage"
summary: "Cart-এ শুধু slug, weight আর qty থাকে। দাম, নাম আর stock limit প্রতিবার server data থেকে হিসাব হয়।"
---

Cart হলো `src/components/cart-provider.tsx`-এ একটা React Context। কোনো cart table নেই: guest shop আর COD-তে লাগে না।

## কী save হয়

```ts
// src/components/cart-provider.tsx
export type CartItem = { slug: string; label: string; qty: number };
const STORAGE_KEY = "pz-cart-v1";
```

`localStorage`-এ যায় শুধু `slug`, `label` (weight) আর `qty`। **দাম না।** গত সপ্তাহের দাম sale শেষ হলে ভুল হবে, আর user নিজেও edit করতে পারে।

## Line store হয় না, বের করা হয়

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

- `products` আসে shop layout থেকে: `getCartProducts()` (cached, server) client provider-এ prop হিসেবে যায়। Cart-এর জন্য যা লাগে শুধু তাই (`slug, nameBn, variants, image, inStock`)।
- `flatMap`-এ `[]` return করলে line চুপচাপ বাদ পড়ে, যেমন admin যে product delete করেছে।
- `qty`-কে `maxQty`-তে clamp করা: stock count, ৫০-এর বেশি না।
- সব `useMemo`-এর ভেতরে, items বা products বদলালে তবেই আবার হিসাব।

## Storage থেকে hydrate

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

- Server-এ `localStorage` নেই, তাই প্রথম render-এ cart খালি, mount-এর পরে saved cart load। Hydration mismatch হয় না।
- `ready` flag দ্বিতীয় effect-কে load-এর আগে saved cart-এর উপর খালি array লিখতে দেয় না।
- `try/catch` কারণ private mode বা ভরা disk-এ throw করতে পারে।

## ছোট touch

- প্রতিটা add-এ `bumpKey` বাড়ে, তাই cart badge-এর animation আবার চলে।
- Fly-to-cart animation (`fly-to-cart.ts`) আর slide-in drawer (`cart-drawer.tsx`)।
- Order successful হলে `/order-success` `<ClearCart />` render করে, `ready` হলে `clear()` call করে।

## এখানে যে helper

```ts
// src/lib/catalog.ts
export const effectivePrice = (variant: Variant) => variant.salePrice ?? variant.price;
export const isCounted = (v: Variant): v is Variant & { stock: number } => typeof v.stock === "number";
export const variantAvailable = (v: Variant) => !isCounted(v) || v.stock > 0;
export const maxQty = (v: Variant) => (isCounted(v) ? Math.min(50, Math.max(0, v.stock)) : 50);
```

একই helper browser cart **আর** server checkout দুই জায়গায় চলে, তাই কী order করা যাবে তা নিয়ে দুই পক্ষ একমত।
