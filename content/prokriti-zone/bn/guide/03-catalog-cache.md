---
title: "Catalog load আর Cache Components"
summary: "\"use cache\" + cacheTag + cacheLife(\"max\") shop page static রাখে; admin আর order থেকে updateTag refresh করে।"
---

Shop প্রায় প্রতিটা page-এ product পড়ে, কিন্তু বদলায় শুধু admin edit করলে বা stock নড়লে। তাই loader চিরকালের জন্য cache, দরকার হলে clear।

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

- `"use cache"` (Next.js 16 Cache Components, `next.config.ts`-এ `cacheComponents: true`) function-এর result cache করে।
- `cacheTag("products")` cache entry-কে একটা নাম দেয়।
- `cacheLife("max")`: সময় দিয়ে expire হয় না। কেউ `updateTag` call করলে তবেই stale।
- `getProduct(slug)`, `productsIn(category)` আর `getCartProducts()` সবাই এই একটা cached list filter করে। ৫০টা product ছোট, তাই অনেক ছোট query-এর চেয়ে এক query-তে সব ভালো।

## Cache কে clear করে

```ts
// src/app/admin/product-actions.ts
function refresh() {
  updateTag(PRODUCTS_TAG);
  revalidatePath("/admin/products");
  revalidatePath("/admin/home");
}
```

- Admin product save, delete বা toggle → `updateTag(PRODUCTS_TAG)`।
- যে order stock count বদলায় → `updateTag(PRODUCTS_TAG)` (section 6)।
- Order cancel করে stock ফেরত → একই।
- Category আর slide-এর নিজের tag (`CATEGORIES_TAG`, `SLIDES_TAG`)।

README-এর "changes show on the site immediately" কথাটা এখান থেকেই: 60 second revalidate-এর জন্য অপেক্ষা নেই।

## Static product page

```ts
// src/app/(shop)/product/[slug]/page.tsx
export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}
```

প্রতিটা product আর category page build-এ prerender হয়। Admin পরে নতুন product add করলে প্রথম visit-এ render হয়; অজানা slug-এ `notFound()`।

## Snake case থেকে camel case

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

Database `snake_case`, UI `catalog.ts`-এর `Product` type। প্রতিটা table-এর একটা mapper, অনুবাদ এক জায়গায়। Seed catalog-ও একই `Product` shape-এ, তাই fallback এমনিতেই কাজ করে।

## ছবি

`next.config.ts`-এ Supabase Storage host (`/storage/v1/object/public/**`) থেকে `next/image` optimise করার অনুমতি। Upload করা ছবি না থাকলে bundled file: `productImage(p)` দেয় `p.image || /images/products/<slug>.jpg`।
