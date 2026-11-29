---
title: "Zod validation middleware"
summary: "Higher-order validate(), per-field errors, stripping unknown keys, and a partial schema for PATCH."
---

```ts
export const validate = (schemas: { body?, params?, query? }): RequestHandler =>
  (req, _res, next) => {
    const errors: FieldError[] = [];
    const params = check(schemas.params, req.params);
    if (!params.ok) throw new AppError(400, "Validation Error", errors); // bad :id first
    check(schemas.query, req.query);
    const body = check(schemas.body, req.body ?? {});
    if (errors.length > 0) throw new AppError(400, "Validation Error", errors);
    if (schemas.body && body.ok) req.body = body.data;  // trimmed + extra keys removed
    next();
  };
```

- `validate(...)` is a **function that returns middleware** (a higher-order function). So each route can get its own schema.
- `safeParse` doesn't throw; it returns a result object. The code collects the errors for all fields together into a `{field, message}` array, which is what the spec wants.
- After parsing, it replaces `req.body` with the clean data. `z.object` **strips** unknown keys (like `organizer_id`), so nobody can send organizer_id in the body and create an event in someone else's name.
- `req.body ?? {}`: in Express 5, `req.body` is undefined when there is no body. So the code treats it as an empty object and shows per-field errors.

## Schema examples

```ts
tickets_booked: z.number().int("...").min(1, "Must be at least 1"),
price: z.number().min(0).refine(v => Math.abs(Math.round(v * 100) - v * 100) < 1e-6,
                                "price can have at most 2 decimal places"),
updateEventSchema = createEventSchema.partial()
   .refine(data => Object.values(data).some(v => v !== undefined), "At least one field is required...")
```

`.partial()` makes every field optional, which is exactly what PATCH needs. `.refine` makes sure at least one field is present; otherwise **empty body → 400**.
