---
title: "Admin products: validation, photos and deals"
summary: "Parsing weight variants, shrinking photos in the browser, uploading to Supabase Storage, cleaning up on failure, and picking today's deals."
---

## Variants come in as JSON

```ts
// src/app/admin/product-actions.ts
function parseVariants(raw: string): Variant[] | string {
  ...
  if (!Array.isArray(list) || list.length < 1) return "অন্তত একটি ওজন ও দাম দিন।";
  if (list.length > 10) return "সর্বোচ্চ ১০টি ওজন রাখা যাবে।";
  for (const v of list as Record<string, unknown>[]) {
    const label = String(v.label ?? "").trim();
    const price = Number(v.price);
    const sale = v.salePrice === "" || v.salePrice == null ? undefined : Number(v.salePrice);
    const stock = v.stock === "" || v.stock == null ? undefined : Number(v.stock);
    if (out.some((o) => o.label === label)) return `"${label}" দুইবার দেওয়া হয়েছে।`;
    if (sale !== undefined && (!Number.isInteger(sale) || sale < 1 || sale >= price))
      return `${label}: ছাড়ের দাম আসল দামের চেয়ে কম হতে হবে।`;
    ...
    out.push({ label, price, ...(sale !== undefined && { salePrice: sale }), ...(stock !== undefined && { stock }) });
  }
  return out;
}
```

- Returns either the clean list or a Bangla error string. The caller checks `typeof variants === "string"`.
- Duplicate labels are rejected, because cart lines and stock updates match on `label`.
- A sale price must be lower than the price.
- A blank stock field means **not counted**, so the key is left out entirely (not saved as `0`).

## Photos: shrink in the browser first

```ts
// src/app/admin/(panel)/shrink-image.ts
/** Shrink a big phone photo in the browser (longest side max `maxSide` px, WEBP) so uploads stay small. */
export async function shrinkImage(file: File, maxSide = 1200): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  ...
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  ...
  canvas.toBlob((b) => ..., "image/webp", 0.85)
}
```

A phone photo can be 5 to 10 MB. Resizing to 1200 px WEBP on the admin's device makes the upload small and fast on mobile data. Product forms use 1200 px, category photos 800, hero slides 1920. `next.config.ts` still caps server action bodies at `10mb` as a hard limit.

## Upload to Storage

```ts
// src/lib/admin-storage.ts
// Not a "use server" file on purpose: nothing here may be callable from the browser.
const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
...
const path = `${folder ? `${folder}/` : ""}${name}-${Date.now()}${rand}.${ext}`;
const { error } = await storage.upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
```

- Every export of a `"use server"` file becomes a callable endpoint. Upload helpers live in a plain `server-only` module so the browser can't call them directly.
- The file type and 5 MB size are checked on the server too (the bucket has the same limits in SQL).
- A new, unique file name per upload, so `cacheControl` of one year is safe: a changed photo gets a new URL.

## No orphan files

```ts
// src/app/admin/product-actions.ts
const uploaded: string[] = [];
const fail = async (error: string): Promise<ProductFormState> => {
  await removeStoredImages(uploaded);
  return { error };
};
```

If the third gallery photo or the database update fails, the photos already uploaded in this request are deleted. After a successful edit, the replaced main photo and removed gallery photos are deleted too. `removeStoredImages` ignores URLs outside the bucket, so bundled `/images/...` photos are never touched.

## Gallery keep list

```ts
if (Array.isArray(raw)) keep = raw.filter((u): u is string => typeof u === "string" && previous.gallery.includes(u));
```

The form sends which existing gallery URLs to keep. The server only accepts URLs this product **already had**, so a forged form can't attach some other URL.

## Delete

`deleteProduct` deletes the row with `.delete().eq("slug", slug).select(...)` to get the photo URLs back in the same call, then removes those files. Past orders are fine: `order_items` keeps its own copy of name and price.

## Today's deals

```ts
// src/app/admin/product-actions.ts  (saveDeals)
const off = await db.from("products").update({ deal: false }).eq("deal", true);
const on = picked.length ? await db.from("products").update({ deal: true }).in("slug", picked) : { error: null };
```

```ts
// src/app/(shop)/page.tsx
const picked = products.filter((p) => p.deal && isInStock(p));
const dealCandidates = picked.length
  ? ...
  : [...products].filter(isInStock).sort((a, b) => bestDiscount(b) - bestDiscount(a)).slice(0, 16);
```

If the admin picks nothing, the 16 biggest discounts are used. The `DealSection` client component then shows 4 of them, rotating every day at Dhaka midnight (`dhakaDay()` adds 6 hours to UTC). The pick happens after mount because the home page is prerendered and only the browser knows today's date.
