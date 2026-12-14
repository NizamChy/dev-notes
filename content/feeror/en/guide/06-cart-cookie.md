---
title: "The bag: a cart in an httpOnly cookie"
summary: "No cart table. Variant ids and quantities in a cookie, parsed line by line, prices always re-read."
---

There is no `carts` table. The bag is a cookie that holds only variant ids and quantities:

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

## Why a cookie

- Guests can shop without an account, and no database write happens per "add to bag".
- Short keys (`v`, `q`) keep the cookie small (browsers cap a cookie at about 4 KB).
- **No price in the cookie.** The user can edit a cookie. The bag page and checkout always read the price from the database.

The cookie is written on the server only:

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

`httpOnly` means page scripts cannot read it, so an injected script cannot tamper with it.

## Parse line by line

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

Validating the whole array at once would throw away the whole bag if one line were bad. `flatMap` + `safeParse` keeps the good lines. `mergeLines` joins duplicates of the same variant and caps the quantity.

## Refuse, don't silently change

```ts
// packages/core/src/cart.ts
if ((existing?.q ?? 0) + q > MAX_QTY_PER_LINE) {
  throw new CartError(`You can add up to ${MAX_QTY_PER_LINE} of each item`, "LINE_LIMIT");
}
```

`addToCart` throws a `CartError` with a code instead of quietly capping. The server action turns it into a message the user sees. There is a unit test for exactly this ("refuses instead of silently dropping or capping").

## Stock check when adding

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

This is a friendly early check. It is **not** the guarantee: someone else can buy the last one between "add" and "checkout". The real guarantee is the stock reservation inside the checkout transaction (next section).

`readAvailableCart()` also filters out lines whose variant was deactivated or whose product was archived, so a stale bag never blocks an order.
