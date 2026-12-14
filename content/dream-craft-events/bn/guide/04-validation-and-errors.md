---
title: "Validation আর error handling"
summary: "validate() middleware res.locals এ কেন রাখে, ApiError, আর Prisma error code কে HTTP status এ বদলানো।"
---

## validate() middleware

```ts
export const validate =
  (schemas: { body?: ZodType; query?: ZodType; params?: ZodType }): RequestHandler =>
  (req, res, next) => {
    if (schemas.params) res.locals.params = schemas.params.parse(req.params);
    if (schemas.query) res.locals.query = schemas.query.parse(req.query);
    if (schemas.body) res.locals.body = schemas.body.parse(req.body ?? {});
    next();
  };
```

**`req.query` এ না রেখে `res.locals` এ কেন?** Express 5 এ `req.query` একটা getter, read-only। Zod এর parse করা value (যেমন `page: "2"` থেকে number `2`) ওখানে বসানো যায় না। তাই সব parsed data `res.locals` এ যায়, আর handler সেখান থেকে পড়ে:

```ts
router.post("/", validate({ body: createSchema }), async (_req, res) => {
  const { eventId, tier, quantity } = res.locals.body as z.infer<typeof createSchema>;
```

Zod 4 schema থেকে কিছু উদাহরণ:

```ts
quantity: z.coerce.number().int().min(1).max(10, "Maximum 10 tickets per booking"),
email: z.string().trim().toLowerCase().email(),
password: z.string().min(8).max(72).regex(/[A-Za-z]/).regex(/[0-9]/),
```

`max(72)` কেন? bcrypt 72 byte এর বেশি পড়ে না, তাই এর বেশি দিলে বাকি অংশ চুপচাপ বাদ যেত।

## ApiError

```ts
export class ApiError extends Error {
  constructor(public readonly status: number, message: string, public readonly details?: unknown) { super(message); }
  static notFound(message = "Resource not found") { return new ApiError(404, message); }
  static conflict(message: string) { return new ApiError(409, message); }
  // badRequest 400, unauthorized 401, forbidden 403
}

throw ApiError.conflict("This event is sold out");
```

Express 5 এ async handler থেকে `throw` করলে বা promise reject হলে error নিজেই error middleware এ যায়। Express 4 এর মতো `try/catch` বা `asyncHandler` wrapper লাগে না।

## একটা errorHandler, সব error

```ts
if (err instanceof ZodError)    → 400 { message: "Validation failed", errors: { field: msg } }
if (err instanceof ApiError)    → err.status
if (err instanceof Prisma.PrismaClientKnownRequestError) {
  P2002 → 409  // unique constraint (একই email এ দুইবার signup)
  P2025 → 404  // update/delete এর row পাওয়া যায়নি
  P2003 → 409  // foreign key (Restrict: event আছে, organizer delete হবে না)
}
if (err instanceof MulterError) → 400 ("Image must be 5MB or smaller")
if (err.type === "entity.parse.failed") → 400 "Malformed JSON body"
বাকি সব → 500, production এ "Something went wrong" (stack leak হয় না)
```

EventHive এ Postgres code ছিল (`23505`), এখানে Prisma নিজের code দেয় (`P2002`)। কাজ একই: DB constraint শেষ সুরক্ষা, আর errorHandler তা কে সুন্দর message এ বদলায়।

## Frontend এ field error

Response এ `errors: { email: "Enter a valid email address" }` আসে। Frontend এর `ApiError` এ `fieldErrors` হিসেবে থাকে, আর form প্রতিটা field এর নিচে message দেখায়। Validation fail হলে `errorMessage()` প্রথম field error টা toast এ দেয়, "Validation failed" এর মতো generic কথা না।
