---
title: "Validation and error handling"
summary: "Why the validate() middleware stores data in res.locals, ApiError, and turning Prisma error codes into HTTP statuses."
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

**Why `res.locals` and not `req.query`?** In Express 5, `req.query` is a getter and read-only. You can't put Zod's parsed values there (for example, `page: "2"` turned into the number `2`). So all parsed data goes into `res.locals`, and the handler reads it from there:

```ts
router.post("/", validate({ body: createSchema }), async (_req, res) => {
  const { eventId, tier, quantity } = res.locals.body as z.infer<typeof createSchema>;
```

Some examples from the Zod 4 schemas:

```ts
quantity: z.coerce.number().int().min(1).max(10, "Maximum 10 tickets per booking"),
email: z.string().trim().toLowerCase().email(),
password: z.string().min(8).max(72).regex(/[A-Za-z]/).regex(/[0-9]/),
```

Why `max(72)`? bcrypt doesn't read more than 72 bytes, so anything longer would be silently dropped.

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

In Express 5, if an async handler throws or a promise rejects, the error goes to the error middleware by itself. You don't need `try/catch` or an `asyncHandler` wrapper like in Express 4.

## One errorHandler, every error

```ts
if (err instanceof ZodError)    → 400 { message: "Validation failed", errors: { field: msg } }
if (err instanceof ApiError)    → err.status
if (err instanceof Prisma.PrismaClientKnownRequestError) {
  P2002 → 409  // unique constraint (signing up twice with the same email)
  P2025 → 404  // the row for update/delete was not found
  P2003 → 409  // foreign key (Restrict: organizer can't be deleted while they have events)
}
if (err instanceof MulterError) → 400 ("Image must be 5MB or smaller")
if (err.type === "entity.parse.failed") → 400 "Malformed JSON body"
everything else → 500, "Something went wrong" in production (no stack leak)
```

EventHive had Postgres codes (`23505`). Here Prisma gives its own codes (`P2002`). The job is the same: the DB constraint is the last line of defense, and errorHandler turns it into a clean message.

## Field errors on the frontend

The response comes with `errors: { email: "Enter a valid email address" }`. The frontend's `ApiError` keeps this as `fieldErrors`, and the form shows the message under each field. When validation fails, `errorMessage()` puts the first field error in the toast, not something generic like "Validation failed".
