---
title: "Admin product: validation, chobi ar deal"
summary: "Weight variant parse, browser e chobi choto kora, Supabase Storage e upload, fail hole porishkar, ar ajker deal bachai."
---

## Variant ashe JSON hoye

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

- Hoy porishkar list, noy Bangla error string return kore. Caller `typeof variants === "string"` check kore.
- Duplicate label reject, karon cart line ar stock update `label` diye mele.
- Sale price ashol dam er cheye kom hote hobe.
- Stock field khali mane **gona hoy na**, tai key tai bad (`0` hishebe save hoy na).

## Chobi: age browser e choto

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

Phone er chobi 5 theke 10 MB hote pare. Admin er device ei 1200 px WEBP banale mobile data te upload choto ar druto. Product form 1200 px, category 800, hero slide 1920. `next.config.ts` server action body `10mb` e cap rakhe, shesh shima hishebe.

## Storage e upload

```ts
// src/lib/admin-storage.ts
// Not a "use server" file on purpose: nothing here may be callable from the browser.
const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
...
const path = `${folder ? `${folder}/` : ""}${name}-${Date.now()}${rand}.${ext}`;
const { error } = await storage.upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
```

- `"use server"` file er protita export callable endpoint hoye jay. Upload helper tai shadharon `server-only` module e, browser shorashori call korte pare na.
- File type ar 5 MB server e o check (bucket er SQL e o eki limit).
- Protita upload e notun unique file naam, tai ek bochhorer `cacheControl` nirapod: bodlano chobi notun URL pay.

## Orphan file nai

```ts
// src/app/admin/product-actions.ts
const uploaded: string[] = [];
const fail = async (error: string): Promise<ProductFormState> => {
  await removeStoredImages(uploaded);
  return { error };
};
```

Tritiyo gallery chobi ba database update fail korle, ei request e already upload hoya chobi delete hoy. Successful edit er pore bodlano main chobi ar sorano gallery chobi o delete. `removeStoredImages` bucket er baire URL ignore kore, tai bundled `/images/...` chobi kokhono chhoy na.

## Gallery keep list

```ts
if (Array.isArray(raw)) keep = raw.filter((u): u is string => typeof u === "string" && previous.gallery.includes(u));
```

Form pathay kon purono gallery URL rakhbe. Server shudhu ei product er **age thekei chilo** emon URL nay, tai jal form onno URL jurte pare na.

## Delete

`deleteProduct` row delete kore `.delete().eq("slug", slug).select(...)` diye, eki call e chobi URL ferot pay, tarpor oi file gulo sorai. Purono order thik thake: `order_items` e naam ar dam er nijer copy ache.

## Ajker deal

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

Admin kichu na bachle shobcheye boro 16 ta discount neya hoy. Tarpor `DealSection` client component egular moddhe 4 ta dekhay, protidin Dhaka r rat 12 tay ghure (`dhakaDay()` UTC te 6 ghonta jog kore). Bachai mount er pore hoy, karon home page prerender kora ar ajker tarikh shudhu browser jane.
