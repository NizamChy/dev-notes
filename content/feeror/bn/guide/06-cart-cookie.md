---
title: "Bag: httpOnly cookie-তে cart"
summary: "Cart table নেই। Cookie-তে variant id আর quantity, line ধরে parse, দাম সবসময় DB থেকে।"
---

কোনো `carts` table নেই। Bag হলো একটা cookie, যেখানে শুধু variant id আর quantity থাকে:

```ts
// packages/core/src/cart.ts
/** Cart lives in a cookie as a compact list; prices are always re-read from the DB. */
export const CART_COOKIE = "feeror_cart";
export const MAX_QTY_PER_LINE = 10;
export const MAX_LINES = 30;

export const cartLineSchema = z.object({
  v: z.uuid(), // variant id
  q: z.number().int().min(1).max(MAX_QTY_PER_LINE),
});
```

## Cookie কেন

- Guest account ছাড়া কিনতে পারে, আর প্রতিটা "add to bag"-এ database-এ লেখা লাগে না।
- ছোট key (`v`, `q`) cookie ছোট রাখে (browser একটা cookie-কে প্রায় 4 KB-তে আটকায়)।
- **Cookie-তে দাম নেই।** User cookie edit করতে পারে। Bag page আর checkout সবসময় database থেকে দাম পড়ে।

Cookie শুধু server-এ লেখা হয়:

```ts
// apps/web/src/lib/cart.ts
(await cookies()).set(CART_COOKIE, serializeCart(lines), {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
});
```

`httpOnly` মানে page-এর script এটা পড়তে পারে না, তাই ঢোকানো script এটা নষ্ট করতে পারে না।

## Line ধরে parse

```ts
// packages/core/src/cart.ts
/** Parses the cart cookie. Bad lines are skipped one by one, so one bad line never empties the bag. */
export function parseCart(raw: string | undefined | null): CartLine[] {
  // ...
  const lines = data.flatMap((item) => {
    const line = cartLineSchema.safeParse(item);
    return line.success ? [line.data] : [];
  });
  return mergeLines(lines).slice(0, MAX_LINES);
}
```

পুরো array একবারে validate করলে একটা খারাপ line-এর জন্য পুরো bag ফেলে দিতে হতো। `flatMap` + `safeParse` ভালো line গুলো রাখে। `mergeLines` একই variant-এর duplicate জোড়া লাগায় আর quantity cap করে।

## চুপচাপ বদলানো না, refuse করা

```ts
// packages/core/src/cart.ts
if ((existing?.q ?? 0) + q > MAX_QTY_PER_LINE) {
  throw new CartError(`You can add up to ${MAX_QTY_PER_LINE} of each item`, "LINE_LIMIT");
}
```

`addToCart` চুপচাপ cap না করে code সহ `CartError` throw করে। Server action এটাকে user-কে দেখানোর message-এ বদলায়। ঠিক এটার জন্য unit test আছে ("refuses instead of silently dropping or capping")।

## Add করার সময় stock check

```ts
// apps/web/src/app/actions.ts
const inBag = lines.find((l) => l.v === variant.id)?.q ?? 0;
if (inBag + parsed.data.quantity > variant.stock) {
  return {
    error:
      variant.stock === 0 ? "Sold out" : `Only ${variant.stock} in stock (${inBag} in your bag)`,
  };
}
```

এটা একটা বন্ধুত্বপূর্ণ আগেভাগের check। এটা **guarantee না**: "add" আর "checkout"-এর মাঝে অন্য কেউ শেষ piece টা কিনে নিতে পারে। আসল guarantee হলো checkout transaction-এর ভেতরের stock reservation (পরের section)।

`readAvailableCart()`-ও ওই line গুলো বাদ দেয় যাদের variant deactivate বা product archive হয়েছে, তাই পুরনো bag কখনো order আটকায় না।
