---
title: "Caching the storefront, and how the admin refreshes it"
summary: "use cache + cacheTag, a signed revalidate endpoint, and an image loader that avoids Vercel's quota."
---

## Cached catalog reads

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

The web app turns on `cacheComponents: true`. With the `"use cache"` directive the result is cached (keyed by the arguments) and labelled with a **tag**. Product, category, filter and menu reads all use the `catalog` tag; a product also gets `product:<slug>`. Most visitors never touch the database.

## The problem: two apps, one cache

The admin is a different Vercel project. When a manager changes a price, the admin cannot call `revalidateTag` on the storefront's cache directly. So it asks over HTTP:

```ts
// apps/admin/src/lib/storefront.ts
await fetch(`${base}/api/revalidate`, {
  method: "POST",
  headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
  body: JSON.stringify({ tags }),
  signal: AbortSignal.timeout(5000),
});
```

- Errors are caught and only logged: a failed refresh must not fail the admin's save (the cache expires within hours anyway).
- 5-second timeout so a slow storefront does not hang the admin.
- Called after product create/update/delete, and after an order is cancelled or returned (stock changed).

## The receiving end

```ts
// apps/web/src/app/api/revalidate/route.ts
const ok =
  secret.length > 0 &&
  given.length === secret.length &&
  timingSafeEqual(Buffer.from(given), Buffer.from(secret));
if (!ok) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
```

- `secret.length > 0`: if the env var is missing, nobody gets in (instead of an empty token matching an empty secret).
- `timingSafeEqual`: a normal `===` stops at the first wrong character, and the timing difference can leak the secret byte by byte. `timingSafeEqual` throws on different lengths, so the length check comes first.
- Tags are filtered to strings and capped at 20, so a caller cannot send a huge list.
- Both apps must share the same `REVALIDATE_SECRET`.

## Images without Vercel Image Optimization

```ts
// apps/web/next.config.ts
// Images are resized by their own CDN (Unsplash/Cloudinary) through a custom loader,
// so they never use Vercel Image Optimization or its free-plan quota.
images: {
  loader: "custom",
  loaderFile: "./src/lib/image-loader.ts",
},
```

The loader in `packages/ui/src/image-loader.ts` rewrites the URL so the image host resizes it: Unsplash gets `w`, `q`, `auto=format` (and a scaled `h` to keep the crop); Cloudinary gets `f_auto,q_auto,w_<width>` after `/upload/`. `next/image` still produces `srcset` for each screen size, but no request ever hits Vercel's optimizer, whose free plan has a small monthly quota.
