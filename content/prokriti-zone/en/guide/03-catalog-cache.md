---
title: "Catalog loading and Cache Components"
summary: "\"use cache\" + cacheTag + cacheLife(\"max\") keep shop pages static; updateTag from admin and orders refreshes them."
---

The shop reads products on almost every page, but they change only when the admin edits or when stock moves. So the loaders are cached forever and cleared on demand.

```ts
// src/lib/products.ts
export const PRODUCTS_TAG = "products";

export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("max");
  if (!process.env.SUPABASE_SECRET_KEY) return seedProducts;
  const { data, error } = await serviceClient()
    .from("products")
    .select("*")
    .eq("active", true)
    .order("sort")
    .order("name_bn");
  if (error) throw new Error(`Could not load products: ${error.message}`);
  return (data as ProductRow[]).map(fromRow);
}
```

- `"use cache"` (Next.js 16 Cache Components, turned on by `cacheComponents: true` in `next.config.ts`) caches the function result.
- `cacheTag("products")` gives the cache entry a name.
- `cacheLife("max")`: no time-based expiry. It only goes stale when someone calls `updateTag`.
- `getProduct(slug)`, `productsIn(category)` and `getCartProducts()` all filter this one cached list. 50 products is small, so one query for everything beats many small queries.

## Who clears the cache

```ts
// src/app/admin/product-actions.ts
function refresh() {
  updateTag(PRODUCTS_TAG);
  revalidatePath("/admin/products");
  revalidatePath("/admin/home");
}
```

- Admin saves, deletes or toggles a product → `updateTag(PRODUCTS_TAG)`.
- An order that changes stock counts → `updateTag(PRODUCTS_TAG)` (section 6).
- Cancelling an order that puts stock back → the same.
- Categories and slides have their own tags (`CATEGORIES_TAG`, `SLIDES_TAG`).

The README promise "changes show on the site immediately" comes from this: there is no 60-second revalidate window to wait for.

## Static product pages

```ts
// src/app/(shop)/product/[slug]/page.tsx
export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}
```

Every product and category page is prerendered at build. A product added later by the admin is rendered on its first visit; an unknown slug gets `notFound()`.

## Snake case to camel case

```ts
// src/lib/product-row.ts
export const fromRow = (r: ProductRow): Product => ({
  slug: r.slug,
  nameBn: r.name_bn,
  ...
  image: r.image_url ?? undefined,
  gallery: r.gallery ?? [],
  deal: r.deal,
});
```

The database uses `snake_case`, the UI uses the `Product` type from `catalog.ts`. One mapper per table keeps that translation in one place, and the seed catalog has the same `Product` shape, so the fallback just works.

## Images

`next.config.ts` allows `next/image` to optimise photos from the Supabase Storage host (`/storage/v1/object/public/**`). Products without an uploaded photo fall back to a bundled file: `productImage(p)` returns `p.image || /images/products/<slug>.jpg`.
