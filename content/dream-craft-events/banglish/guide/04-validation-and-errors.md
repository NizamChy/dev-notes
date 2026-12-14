---
title: "Validation ar error handling"
summary: "validate() middleware res.locals e keno rakhe, ApiError, ar Prisma error code ke HTTP status e bodlano."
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

**`req.query` e na rekhe `res.locals` e keno?** Express 5 e `req.query` ekta getter, read-only. Zod er parse kora value (jemon `page: "2"` theke number `2`) okhane boshano jay na. Tai shob parsed data `res.locals` e jay, ar handler sekhan theke pore:

```ts
router.post("/", validate({ body: createSchema }), async (_req, res) => {
  const { eventId, tier, quantity } = res.locals.body as z.infer<typeof createSchema>;
```

Zod 4 schema theke kichu udahoron:

```ts
quantity: z.coerce.number().int().min(1).max(10, "Maximum 10 tickets per booking"),
email: z.string().trim().toLowerCase().email(),
password: z.string().min(8).max(72).regex(/[A-Za-z]/).regex(/[0-9]/),
```

`max(72)` keno? bcrypt 72 byte er beshi pore na, tai er beshi dile baki ongsho chupchap bad jeto.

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

Express 5 e async handler theke `throw` korle ba promise reject hole error nijei error middleware e jay. Express 4 er moto `try/catch` ba `asyncHandler` wrapper lage na.

## Ekta errorHandler, shob error

```ts
if (err instanceof ZodError)    → 400 { message: "Validation failed", errors: { field: msg } }
if (err instanceof ApiError)    → err.status
if (err instanceof Prisma.PrismaClientKnownRequestError) {
  P2002 → 409  // unique constraint (eki email e duibar signup)
  P2025 → 404  // update/delete er row pawa jay nai
  P2003 → 409  // foreign key (Restrict: event ache, organizer delete hobe na)
}
if (err instanceof MulterError) → 400 ("Image must be 5MB or smaller")
if (err.type === "entity.parse.failed") → 400 "Malformed JSON body"
baki shob → 500, production e "Something went wrong" (stack leak hoy na)
```

EventHive e Postgres code chilo (`23505`), ekhane Prisma nijer code dey (`P2002`). Kaj eki: DB constraint shesh surokkha, ar errorHandler ta ke shundor message e bodlay.

## Frontend e field error

Response e `errors: { email: "Enter a valid email address" }` ashe. Frontend er `ApiError` e `fieldErrors` hishebe thake, ar form protita field er niche message dekhay. Validation fail hole `errorMessage()` prothom field error ta toast e dey, "Validation failed" er moto generic kotha na.
