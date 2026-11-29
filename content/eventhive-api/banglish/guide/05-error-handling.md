---
title: "Centralized error handling"
summary: "AppError class, 4-parameter error middleware, ar Express 5 keno try/catch chara chole."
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
    Object.setPrototypeOf(this, AppError.prototype); // instanceof thik moto kaj korar jonno
  }
}
```

Code er je kono jaygay `throw new AppError(404, "Event not found")` likhlei holo. Kono try/catch ba `res.status()` lagbe na.

## errorHandler: 4 parameter middleware

```ts
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  const body = { success: false, message: "Internal Server Error" };

  if (err instanceof AppError)                 { statusCode = err.statusCode; body.message = err.message; /* ... */ }
  else if (err instanceof ZodError)            { statusCode = 400; body.message = "Validation Error"; /* ... */ }
  else if (err.type === "entity.parse.failed") { statusCode = 400; /* bhul JSON */ }
  else if (err.code === "23505")               { statusCode = 409; /* pg unique violation */ }
  else if (/* CHECK / NOT NULL / FK codes */)  { statusCode = 400; }

  if (statusCode >= 500) console.error(err); // asol error shudhu server log e
  res.status(statusCode).json(body);
};
```

- Express **4 ta parameter** (`err, req, res, next`) dekhe chine ney je eta error handler. 3 parameter dile normal middleware bhabe.
- Eta `app.ts` e shob route er **sheshe** register kora, jate shob jaygar error ekhane ashe.
- **Express 5 er subidha:** async handler e error throw hole ba promise reject hole Express 5 nije sheta `next(err)` e pathiye dey. Express 4 e `catchAsync` wrapper lagto, ekhane lage na. Tai controller e kono try/catch nai.
- **Security:** client kokhono stack trace ba raw SQL error dekhe na. Shudhu porishkar message pay.

Er porei `notFoundHandler` ache: kono route match na korle 404 dey.
