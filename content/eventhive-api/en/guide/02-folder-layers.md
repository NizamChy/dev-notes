---
title: "Folder structure & what each layer does"
summary: "What lives in which file, and what the route, controller, service and repository each do and don't do."
---

```text
src/
├── app.ts              Express app: middleware, routes, error handler
├── server.ts           app.listen() — for running locally
├── config/env.ts       reads variables from .env, crashes if one is missing
├── config/db.ts        one shared pg Pool
├── db/schema.sql       tables, constraints, triggers
├── db/init.ts          runs schema.sql on the DB (npm run db:init)
├── middleware/         auth, validate, error
├── types/express.d.ts  TypeScript type for req.user
├── utils/              AppError, jwt, sendResponse, transaction, commonSchemas
└── modules/
    ├── auth/     auth.route → controller → service → repository (+ validation)
    ├── event/    same pattern
    └── booking/  same pattern
```

| Layer | What it does | What it does NOT do |
| --- | --- | --- |
| **route** | Sets the URL + method + middleware chain | No logic |
| **controller** | Takes input from `req` and `req.user`; calls the service; `sendResponse` | Doesn't write SQL, doesn't check rules |
| **service** | Business rules: decides on 404/403/400/409, transactions | Doesn't know about `req`/`res` |
| **repository** | Parameterized SQL queries, returns rows | Doesn't know HTTP status codes |
| **validation** | Zod schema: the shape of the input | Doesn't check the DB |

**Why split it like this?** When you change one thing, you don't have to touch other places. For example, if the DB changes, only the repository changes. Testing gets easier, and you can tell where each job happens just by looking at the files. This is called **separation of concerns**.
