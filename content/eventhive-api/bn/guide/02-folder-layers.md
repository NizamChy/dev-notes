---
title: "Folder structure ও layer এর কাজ"
summary: "কোন file এ কী থাকে, আর route, controller, service, repository কে কী করে আর কী করে না।"
---

```text
src/
├── app.ts              Express app: middleware, routes, error handler
├── server.ts           app.listen() — local এ চালানোর জন্য
├── config/env.ts       .env থেকে variable পড়ে, না থাকলে crash
├── config/db.ts        একটা shared pg Pool
├── db/schema.sql       table, constraint, trigger
├── db/init.ts          schema.sql টা DB তে run করে (npm run db:init)
├── middleware/         auth, validate, error
├── types/express.d.ts  req.user এর TypeScript type
├── utils/              AppError, jwt, sendResponse, transaction, commonSchemas
└── modules/
    ├── auth/     auth.route → controller → service → repository (+ validation)
    ├── event/    same pattern
    └── booking/  same pattern
```

| Layer | কী করে | কী করে না |
| --- | --- | --- |
| **route** | URL + method + middleware chain ঠিক করে | কোনো logic নেই |
| **controller** | `req` থেকে input, `req.user` নেয়; service call করে; `sendResponse` | SQL লেখে না, rule check করে না |
| **service** | Business rule: 404/403/400/409 এর সিদ্ধান্ত, transaction | `req`/`res` চেনে না |
| **repository** | Parameterized SQL query, row return | HTTP status জানে না |
| **validation** | Zod schema: input এর shape | DB check করে না |

**কেন এমন ভাগ?** একটা জিনিস বদলালে অন্য জায়গায় হাত দিতে হয় না। যেমন DB বদলালে শুধু repository বদলাবে। Test করা সহজ হয়, আর file দেখলেই বোঝা যায় কোন কাজ কোথায় হচ্ছে। একে বলে **separation of concerns**।
