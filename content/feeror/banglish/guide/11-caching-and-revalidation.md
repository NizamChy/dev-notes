---
title: "Storefront cache, ar admin kivabe eta refresh kore"
summary: "use cache + cacheTag, signed revalidate endpoint, ar Vercel er quota edano image loader."
---

## Cached catalog read

```ts
// apps/web/src/lib/data.ts
/** Every storefront catalogue read is cached and tagged "catalog"; admin edits refresh it. */
export async function cachedProducts(filters: ProductFilters) {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  return listProducts(filters);
}
```

Web app e `cacheComponents: true` chalu. `"use cache"` directive diye result cache hoy (argument onujayi key), ar ekta **tag** lage. Product, category, filter ar menu shob read e `catalog` tag; ekta product `product:<slug>` o pay. Beshirbhag visitor database chhoy-i na.

## Shomossha: duita app, ekta cache

Admin alada Vercel project. Manager dam bodlale admin shorashori storefront er cache e `revalidateTag` dakte pare na. Tai HTTP diye bole:

```ts
// apps/admin/src/lib/storefront.ts
await fetch(`${base}/api/revalidate`, {
  method: "POST",
  headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
  body: JSON.stringify({ tags }),
  signal: AbortSignal.timeout(5000),
});
```

- Error dhora hoy ar shudhu log hoy: refresh fail holeo admin er save fail hobe na (cache emnitei kichu ghontay expire hoy).
- 5 second timeout, jate dhir storefront admin ke atke na rakhe.
- Dakha hoy product create/update/delete er por, ar order cancel ba return er por (stock bodleche).

## Grohon korar dik

```ts
// apps/web/src/app/api/revalidate/route.ts
const ok =
  secret.length > 0 &&
  given.length === secret.length &&
  timingSafeEqual(Buffer.from(given), Buffer.from(secret));
if (!ok) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
```

- `secret.length > 0`: env var na thakle keu dhukte pare na (khali token khali secret er shathe mile jawa atkay).
- `timingSafeEqual`: shadharon `===` prothom bhul character e theme jay, ar shomoyer parthokko secret ke byte dhore leak korte pare. Length alada hole `timingSafeEqual` throw kore, tai length check age.
- Tag gulo string e filter ar 20 e cap, tai caller boro list pathate pare na.
- Duita app e eki `REVALIDATE_SECRET` thakte hobe.

## Vercel Image Optimization chara image

```ts
// apps/web/next.config.ts
// Images are resized by their own CDN (Unsplash/Cloudinary) through a custom loader,
// so they never use Vercel Image Optimization or its free-plan quota.
images: {
  loader: "custom",
  loaderFile: "./src/lib/image-loader.ts",
},
```

`packages/ui/src/image-loader.ts` er loader URL emon bhabe likhe dey jate image host nijei resize kore: Unsplash pay `w`, `q`, `auto=format` (crop thik rakhte scale kora `h` o); Cloudinary pay `/upload/` er por `f_auto,q_auto,w_<width>`. `next/image` tobuo protita screen size er jonno `srcset` banay, kintu kono request Vercel er optimizer e jay na, jar free plan e mashik quota chhoto.
