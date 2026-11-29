---
title: "Centralized error handling"
summary: "The AppError class, the 4-parameter error middleware, and why Express 5 works without try/catch."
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
    Object.setPrototypeOf(this, AppError.prototype); // so instanceof works correctly
  }
}
```

Anywhere in the code, you just write `throw new AppError(404, "Event not found")`. No try/catch or `res.status()` needed.

## errorHandler: 4-parameter middleware

```ts
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  const body = { success: false, message: "Internal Server Error" };

  if (err instanceof AppError)                 { statusCode = err.statusCode; body.message = err.message; /* ... */ }
  else if (err instanceof ZodError)            { statusCode = 400; body.message = "Validation Error"; /* ... */ }
  else if (err.type === "entity.parse.failed") { statusCode = 400; /* bad JSON */ }
  else if (err.code === "23505")               { statusCode = 409; /* pg unique violation */ }
  else if (/* CHECK / NOT NULL / FK codes */)  { statusCode = 400; }

  if (statusCode >= 500) console.error(err); // the real error goes only to the server log
  res.status(statusCode).json(body);
};
```

- Express sees the **4 parameters** (`err, req, res, next`) and knows this is an error handler. With 3 parameters it treats it as normal middleware.
- It is registered in `app.ts` **after** all routes, so errors from everywhere end up here.
- **What Express 5 gives you:** if an async handler throws or a promise rejects, Express 5 sends it to `next(err)` by itself. Express 4 needed a `catchAsync` wrapper; here you don't. That's why the controllers have no try/catch.
- **Security:** the client never sees a stack trace or a raw SQL error. It only gets a clean message.

Right after it comes `notFoundHandler`: if no route matches, it returns 404.
