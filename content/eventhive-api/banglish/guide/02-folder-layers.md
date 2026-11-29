---
title: "Folder structure & layer er kaj"
summary: "Kon file e ki thake, ar route, controller, service, repository ke ki kore ar ki kore na."
---

```text
src/
├── app.ts              Express app: middleware, routes, error handler
├── server.ts           app.listen() — local e chalanor jonno
├── config/env.ts       .env theke variable porey, na thakle crash
├── config/db.ts        ekta shared pg Pool
├── db/schema.sql       table, constraint, trigger
├── db/init.ts          schema.sql ta DB te run kore (npm run db:init)
├── middleware/         auth, validate, error
├── types/express.d.ts  req.user er TypeScript type
├── utils/              AppError, jwt, sendResponse, transaction, commonSchemas
└── modules/
    ├── auth/     auth.route → controller → service → repository (+ validation)
    ├── event/    same pattern
    └── booking/  same pattern
```

| Layer | Ki kore | Ki kore NA |
| --- | --- | --- |
| **route** | URL + method + middleware chain thik kore | Kono logic nai |
| **controller** | `req` theke input, `req.user` ney; service call kore; `sendResponse` | SQL likhe na, rule check kore na |
| **service** | Business rule: 404/403/400/409 er siddhanto, transaction | `req`/`res` chene na |
| **repository** | Parameterized SQL query, row return | HTTP status jane na |
| **validation** | Zod schema: input er shape | DB check kore na |

**Keno emon bhag?** Ekta jinish change korle onno jaygay hat dite hoy na. Jemon DB change hole shudhu repository bodlabe. Test kora sohoj hoy, ar file dekhlei bujha jay kon kaj kothay hocche. Eke bole **separation of concerns**.
