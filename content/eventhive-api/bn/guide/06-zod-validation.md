---
title: "Zod validation middleware"
summary: "Higher-order validate(), field-wise error, unknown key strip, আর PATCH এর partial schema।"
---

```ts
export const validate = (schemas: { body?, params?, query? }): RequestHandler =>
  (req, _res, next) => {
    const errors: FieldError[] = [];
    const params = check(schemas.params, req.params);
    if (!params.ok) throw new AppError(400, "Validation Error", errors); // ভুল :id আগে
    check(schemas.query, req.query);
    const body = check(schemas.body, req.body ?? {});
    if (errors.length > 0) throw new AppError(400, "Validation Error", errors);
    if (schemas.body && body.ok) req.body = body.data;  // trimmed + বাড়তি key বাদ
    next();
  };
```

- `validate(...)` হলো একটা **function যেটা middleware return করে** (higher-order function)। তাই প্রতিটা route এর জন্য আলাদা schema দেওয়া যায়।
- `safeParse` throw করে না, result object দেয়। সব field এর error একসাথে collect করে `{field, message}` array বানায়, আর spec ও এটাই চায়।
- Parse এর পর `req.body` কে clean data দিয়ে replace করে। `z.object` অজানা key (যেমন `organizer_id`) **strip করে দেয়**, তাই কেউ body তে organizer_id পাঠিয়ে অন্যের নামে event বানাতে পারবে না।
- `req.body ?? {}`: body না থাকলে Express 5 এ `req.body` undefined হয়। তাই খালি object ধরে field-wise error দেখানো হয়।

## Schema এর উদাহরণ

```ts
tickets_booked: z.number().int("...").min(1, "Must be at least 1"),
price: z.number().min(0).refine(v => Math.abs(Math.round(v * 100) - v * 100) < 1e-6,
                                "price can have at most 2 decimal places"),
updateEventSchema = createEventSchema.partial()
   .refine(data => Object.values(data).some(v => v !== undefined), "At least one field is required...")
```

`.partial()` সব field optional করে দেয়, আর PATCH এর জন্য ঠিক এটাই দরকার। `.refine` নিশ্চিত করে যে কমপক্ষে একটা field আছে, না হলে **empty body → 400**।
