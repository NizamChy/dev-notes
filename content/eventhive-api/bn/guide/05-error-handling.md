---
title: "Centralized error handling"
summary: "AppError class, 4-parameter error middleware, আর Express 5 কেন try/catch ছাড়া চলে।"
---

## AppError: custom error class

```ts
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errors?: FieldError[];
  constructor(statusCode: number, message: string, errors?: FieldError[]) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    Object.setPrototypeOf(this, AppError.prototype); // instanceof ঠিকমতো কাজ করার জন্য
  }
}
```

Code এর যেকোনো জায়গায় `throw new AppError(404, "Event not found")` লিখলেই হলো। কোনো try/catch বা `res.status()` লাগবে না।

## errorHandler: 4 parameter middleware

```ts
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  const body = { success: false, message: "Internal Server Error" };

  if (err instanceof AppError)                 { statusCode = err.statusCode; body.message = err.message; /* ... */ }
  else if (err instanceof ZodError)            { statusCode = 400; body.message = "Validation Error"; /* ... */ }
  else if (err.type === "entity.parse.failed") { statusCode = 400; /* ভুল JSON */ }
  else if (err.code === "23505")               { statusCode = 409; /* pg unique violation */ }
  else if (/* CHECK / NOT NULL / FK codes */)  { statusCode = 400; }

  if (statusCode >= 500) console.error(err); // আসল error শুধু server log এ
  res.status(statusCode).json(body);
};
```

- Express **4 টা parameter** (`err, req, res, next`) দেখে চিনে নেয় যে এটা error handler। 3 টা parameter দিলে সাধারণ middleware ভাবে।
- এটা `app.ts` এ সব route এর **শেষে** register করা, যাতে সব জায়গার error এখানে আসে।
- **Express 5 এর সুবিধা:** async handler এ error throw হলে বা promise reject হলে Express 5 নিজেই সেটা `next(err)` এ পাঠিয়ে দেয়। Express 4 এ `catchAsync` wrapper লাগত, এখানে লাগে না। তাই controller এ কোনো try/catch নেই।
- **Security:** client কখনো stack trace বা raw SQL error দেখে না। শুধু পরিষ্কার message পায়।

এর পরেই `notFoundHandler` আছে: কোনো route match না করলে 404 দেয়।
