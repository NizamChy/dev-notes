---
title: "Auth middleware ও RBAC"
summary: "Token extract, 401 বনাম 403, ownership check কোথায়, আর req.user এর type।"
---

```ts
const extractToken = (header) => {
  const parts = header.trim().split(/\s+/);
  if (parts.length === 2 && parts[0].toLowerCase() === "bearer") return parts[1]; // "Bearer xxx"
  if (parts.length === 1 && parts[0].toLowerCase() !== "bearer") return parts[0]; // "xxx"
  return null;
};

export const auth = (...allowedRoles: UserRole[]): RequestHandler => (req, _res, next) => {
  const token = extractToken(req.headers.authorization);
  if (!token) throw new AppError(401, "...missing or malformed");
  let user;
  try { user = verifyToken(token); } catch { throw new AppError(401, "...invalid or expired"); }
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role))
    throw new AppError(403, "Forbidden...");
  req.user = user;
  next();
};
```

| ব্যবহার | মানে |
| --- | --- |
| `auth()` | যে কেউ logged in থাকলেই চলবে (GET /bookings, cancel) |
| `auth("organizer")` | শুধু organizer (event create/update/delete) |
| `auth("attendee","organizer")` | দুইজনই (booking) |

- **401 বনাম 403:** 401 মানে "তুমি কে জানি না" (token নেই বা ভুল)। 403 মানে "তুমি কে জানি, কিন্তু তোমার অনুমতি নেই"।
- **RBAC** মানে Role-Based Access Control: route এ role এর list দেওয়া থাকে, middleware token এর role মিলিয়ে দেখে।
- **Ownership** check (নিজের event কিনা) middleware এ হয় না, service এ হয়। কারণ এর জন্য DB থেকে event পড়তে হয়। Spec এর order: আগে **404** (আছে কিনা), তারপর **403** (তোমার কিনা)।

## req.user এর type (types/express.d.ts)

```ts
declare global {
  namespace Express {
    interface Request { user?: JwtUserPayload; }
  }
}
```

Express এর `Request` type এ `user` property নেই, তাই strict mode এ `req.user` লিখলে error দেয়। **Declaration merging** দিয়ে interface টা extend করা হয়েছে। Controller এ `getAuthUser(req)` helper ব্যবহার করা হয়, যেটা user না থাকলে 401 throw করে। ফলে `!` (non-null assertion) দরকার হয় না।
