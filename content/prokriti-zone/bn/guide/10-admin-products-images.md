---
title: "Admin product: validation, ছবি আর deal"
summary: "Weight variant parse, browser-এ ছবি ছোট করা, Supabase Storage-এ upload, fail হলে পরিষ্কার, আর আজকের deal বাছাই।"
---

## Variant আসে JSON হয়ে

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

- হয় পরিষ্কার list, নয় বাংলা error string return করে। Caller `typeof variants === "string"` check করে।
- Duplicate label reject, কারণ cart line আর stock update `label` দিয়ে মেলে।
- Sale price আসল দামের চেয়ে কম হতে হবে।
- Stock field খালি মানে **গোনা হয় না**, তাই key-টাই বাদ (`0` হিসেবে save হয় না)।

## ছবি: আগে browser-এ ছোট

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

Phone-এর ছবি 5 থেকে 10 MB হতে পারে। Admin-এর device-এই 1200 px WEBP বানালে mobile data-তে upload ছোট আর দ্রুত। Product form 1200 px, category 800, hero slide 1920। `next.config.ts` server action body `10mb`-এ cap রাখে, শেষ সীমা হিসেবে।

## Storage-এ upload

```ts
// src/lib/admin-storage.ts
// Not a "use server" file on purpose: nothing here may be callable from the browser.
const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
...
const path = `${folder ? `${folder}/` : ""}${name}-${Date.now()}${rand}.${ext}`;
const { error } = await storage.upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
```

- `"use server"` file-এর প্রতিটা export callable endpoint হয়ে যায়। Upload helper তাই সাধারণ `server-only` module-এ, browser সরাসরি call করতে পারে না।
- File type আর 5 MB server-এও check (bucket-এর SQL-এও একই limit)।
- প্রতিটা upload-এ নতুন unique file নাম, তাই এক বছরের `cacheControl` নিরাপদ: বদলানো ছবি নতুন URL পায়।

## Orphan file নেই

```ts
// src/app/admin/product-actions.ts
const uploaded: string[] = [];
const fail = async (error: string): Promise<ProductFormState> => {
  await removeStoredImages(uploaded);
  return { error };
};
```

তৃতীয় gallery ছবি বা database update fail করলে, এই request-এ আগেই upload হওয়া ছবি delete হয়। Successful edit-এর পরে বদলানো main ছবি আর সরানো gallery ছবিও delete। `removeStoredImages` bucket-এর বাইরের URL ignore করে, তাই bundled `/images/...` ছবি কখনো ছোঁয় না।

## Gallery keep list

```ts
if (Array.isArray(raw)) keep = raw.filter((u): u is string => typeof u === "string" && previous.gallery.includes(u));
```

Form পাঠায় কোন পুরনো gallery URL রাখবে। Server শুধু এই product-এর **আগে থেকেই ছিল** এমন URL নেয়, তাই জাল form অন্য URL জুড়তে পারে না।

## Delete

`deleteProduct` row delete করে `.delete().eq("slug", slug).select(...)` দিয়ে, একই call-এ ছবির URL ফেরত পায়, তারপর ওই file-গুলো সরায়। পুরনো order ঠিক থাকে: `order_items`-এ নাম আর দামের নিজের copy আছে।

## আজকের deal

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

Admin কিছু না বাছলে সবচেয়ে বড় ১৬টা discount নেওয়া হয়। তারপর `DealSection` client component এগুলোর মধ্যে ৪টা দেখায়, প্রতিদিন ঢাকার রাত ১২টায় ঘোরে (`dhakaDay()` UTC-তে ৬ ঘণ্টা যোগ করে)। বাছাই mount-এর পরে হয়, কারণ home page prerender করা আর আজকের তারিখ শুধু browser জানে।
