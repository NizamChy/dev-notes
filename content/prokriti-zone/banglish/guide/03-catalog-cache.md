---
title: "Catalog load ar Cache Components"
summary: "\"use cache\" + cacheTag + cacheLife(\"max\") shop page static rakhe; admin ar order theke updateTag refresh kore."
---

Shop prai protita page e product pore, kintu bodlay shudhu admin edit korle ba stock norle. Tai loader chirokaler jonno cache, dorkar hole clear.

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

- `"use cache"` (Next.js 16 Cache Components, `next.config.ts` e `cacheComponents: true`) function er result cache kore.
- `cacheTag("products")` cache entry ke ekta naam dey.
- `cacheLife("max")`: shomoy diye expire hoy na. Keu `updateTag` call korle tobei stale.
- `getProduct(slug)`, `productsIn(category)` ar `getCartProducts()` shobai ei ekta cached list filter kore. 50 ta product choto, tai onek choto query er cheye ek query te shob bhalo.

## Cache ke clear kore

```ts
// src/app/admin/product-actions.ts
function refresh() {
  updateTag(PRODUCTS_TAG);
  revalidatePath("/admin/products");
  revalidatePath("/admin/home");
}
```

- Admin product save, delete ba toggle → `updateTag(PRODUCTS_TAG)`.
- Je order stock count bodlay → `updateTag(PRODUCTS_TAG)` (section 6).
- Order cancel kore stock ferot → eki.
- Category ar slide er nijer tag (`CATEGORIES_TAG`, `SLIDES_TAG`).

README er "changes show on the site immediately" kotha ta eikhan thekei: 60 second revalidate er jonno opekkha nai.

## Static product page

```ts
// src/app/(shop)/product/[slug]/page.tsx
export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}
```

Protita product ar category page build e prerender hoy. Admin pore notun product add korle prothom visit e render hoy; ojana slug e `notFound()`.

## Snake case theke camel case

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

Database `snake_case`, UI `catalog.ts` er `Product` type. Protita table er ekta mapper, onubad ek jaygay. Seed catalog o eki `Product` shape e, tai fallback emnitei kaj kore.

## Chobi

`next.config.ts` e Supabase Storage host (`/storage/v1/object/public/**`) theke `next/image` optimise korar permission. Upload kora chobi na thakle bundled file: `productImage(p)` dey `p.image || /images/products/<slug>.jpg`.
