---
title: "Zod validation middleware"
summary: "Higher-order validate(), field-wise error, unknown key strip, ar PATCH er partial schema."
---

```ts
export const validate = (schemas: { body?, params?, query? }): RequestHandler =>
  (req, _res, next) => {
    const errors: FieldError[] = [];
    const params = check(schemas.params, req.params);
    if (!params.ok) throw new AppError(400, "Validation Error", errors); // bhul :id age
    check(schemas.query, req.query);
    const body = check(schemas.body, req.body ?? {});
    if (errors.length > 0) throw new AppError(400, "Validation Error", errors);
    if (schemas.body && body.ok) req.body = body.data;  // trimmed + extra key bad
    next();
  };
```

- `validate(...)` ekta **function je middleware return kore** (higher-order function). Tai prottek route er jonno alada schema deya jay.
- `safeParse` throw kore na, result object dey. Shob field er error ekshathe collect kore `{field, message}` array banay, ar spec o eta chay.
- Parse er por `req.body` ke clean data diye replace kore. `z.object` ojana key (jemon `organizer_id`) **strip kore dey**, tai keu body te organizer_id pathiye onner naame event banate parbe na.
- `req.body ?? {}`: body na thakle Express 5 e `req.body` undefined hoy. Tai khali object dhore field-wise error dekhano hoy.

## Schema er udahoron

```ts
tickets_booked: z.number().int("...").min(1, "Must be at least 1"),
price: z.number().min(0).refine(v => Math.abs(Math.round(v * 100) - v * 100) < 1e-6,
                                "price can have at most 2 decimal places"),
updateEventSchema = createEventSchema.partial()
   .refine(data => Object.values(data).some(v => v !== undefined), "At least one field is required...")
```

`.partial()` shob field optional kore dey, ar PATCH er jonno thik eta dorkar. `.refine` nishchit kore je kompokkhe ekta field ache, na hole **empty body → 400**.
