---
title: "Bag: httpOnly cookie te cart"
summary: "Cart table nai. Cookie te variant id ar quantity, line dhore parse, dam shob shomoy DB theke."
---

Kono `carts` table nai. Bag holo ekta cookie, jekhane shudhu variant id ar quantity thake:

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

## Cookie keno

- Guest account chara kinte pare, ar protita "add to bag" e database e lekha lage na.
- Chhoto key (`v`, `q`) cookie chhoto rakhe (browser ekta cookie ke pray 4 KB e atkay).
- **Cookie te dam nai.** User cookie edit korte pare. Bag page ar checkout shob shomoy database theke dam pore.

Cookie shudhu server e lekha hoy:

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

`httpOnly` mane page er script eta porte pare na, tai dhukano script eta nosto korte pare na.

## Line dhore parse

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

Puro array ekbare validate korle ekta kharap line er jonno puro bag fele dite hoto. `flatMap` + `safeParse` bhalo line gulo rakhe. `mergeLines` eki variant er duplicate jora lagay ar quantity cap kore.

## Chupchap bodlano na, refuse kora

```ts
// packages/core/src/cart.ts
if ((existing?.q ?? 0) + q > MAX_QTY_PER_LINE) {
  throw new CartError(`You can add up to ${MAX_QTY_PER_LINE} of each item`, "LINE_LIMIT");
}
```

`addToCart` chupchap cap na kore code shoho `CartError` throw kore. Server action eta user ke dekhanor message e bodlay. Thik eitar jonno unit test ache ("refuses instead of silently dropping or capping").

## Add korar shomoy stock check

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

Eta ekta bondhuttopurno age-bhager check. Eta **guarantee na**: "add" ar "checkout" er majhe onno keu shesh piece ta kine nite pare. Ashol guarantee holo checkout transaction er bhetorer stock reservation (porer section).

`readAvailableCart()` o oi line gulo bad dey jader variant deactivate ba product archive hoyeche, tai purono bag kokhono order atkay na.
