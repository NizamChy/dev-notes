---
title: "Storefront cache, আর admin কীভাবে এটা refresh করে"
summary: "use cache + cacheTag, signed revalidate endpoint, আর Vercel-এর quota এড়ানো image loader।"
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

Web app-এ `cacheComponents: true` চালু। `"use cache"` directive দিয়ে result cache হয় (argument অনুযায়ী key), আর একটা **tag** লাগে। Product, category, filter আর menu সব read-এ `catalog` tag; একটা product `product:<slug>`-ও পায়। বেশিরভাগ visitor database ছোঁয়-ই না।

## সমস্যা: দুইটা app, একটা cache

Admin আলাদা Vercel project। Manager দাম বদলালে admin সরাসরি storefront-এর cache-এ `revalidateTag` ডাকতে পারে না। তাই HTTP দিয়ে বলে:

```ts
// apps/admin/src/lib/storefront.ts
await fetch(`${base}/api/revalidate`, {
  method: "POST",
  headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
  body: JSON.stringify({ tags }),
  signal: AbortSignal.timeout(5000),
});
```

- Error ধরা হয় আর শুধু log হয়: refresh fail হলেও admin-এর save fail হবে না (cache এমনিতেই কয়েক ঘণ্টায় expire হয়)।
- 5 second timeout, যাতে ধীর storefront admin-কে আটকে না রাখে।
- ডাকা হয় product create/update/delete-এর পর, আর order cancel বা return-এর পর (stock বদলেছে)।

## গ্রহণ করার দিক

```ts
// apps/web/src/app/api/revalidate/route.ts
const ok =
  secret.length > 0 &&
  given.length === secret.length &&
  timingSafeEqual(Buffer.from(given), Buffer.from(secret));
if (!ok) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
```

- `secret.length > 0`: env var না থাকলে কেউ ঢুকতে পারে না (খালি token খালি secret-এর সাথে মিলে যাওয়া আটকায়)।
- `timingSafeEqual`: সাধারণ `===` প্রথম ভুল character-এ থেমে যায়, আর সময়ের পার্থক্য secret-কে byte ধরে leak করতে পারে। Length আলাদা হলে `timingSafeEqual` throw করে, তাই length check আগে।
- Tag গুলো string-এ filter আর 20-এ cap, তাই caller বড় list পাঠাতে পারে না।
- দুইটা app-এ একই `REVALIDATE_SECRET` থাকতে হবে।

## Vercel Image Optimization ছাড়া image

```ts
// apps/web/next.config.ts
// Images are resized by their own CDN (Unsplash/Cloudinary) through a custom loader,
// so they never use Vercel Image Optimization or its free-plan quota.
images: {
  loader: "custom",
  loaderFile: "./src/lib/image-loader.ts",
},
```

`packages/ui/src/image-loader.ts`-এর loader URL এমনভাবে লিখে দেয় যাতে image host নিজেই resize করে: Unsplash পায় `w`, `q`, `auto=format` (crop ঠিক রাখতে scale করা `h`-ও); Cloudinary পায় `/upload/`-এর পর `f_auto,q_auto,w_<width>`। `next/image` তবুও প্রতিটা screen size-এর জন্য `srcset` বানায়, কিন্তু কোনো request Vercel-এর optimizer-এ যায় না, যার free plan-এ মাসিক quota ছোট।
