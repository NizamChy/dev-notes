---
title: "Auth middleware & RBAC"
summary: "Extracting the token, 401 vs 403, where the ownership check goes, and the type of req.user."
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

| Use | Meaning |
| --- | --- |
| `auth()` | Works for anyone who is logged in (GET /bookings, cancel) |
| `auth("organizer")` | Organizers only (create/update/delete event) |
| `auth("attendee","organizer")` | Both (booking) |

- **401 vs 403:** 401 means "I don't know who you are" (no token or a bad one). 403 means "I know who you are, but you're not allowed".
- **RBAC** means Role-Based Access Control: the route lists the allowed roles, and the middleware matches them against the role in the token.
- The **ownership** check (is this your own event?) doesn't happen in the middleware; it happens in the service. That's because it needs to read the event from the DB. The spec's order: first **404** (does it exist?), then **403** (is it yours?).

## The type of req.user (types/express.d.ts)

```ts
declare global {
  namespace Express {
    interface Request { user?: JwtUserPayload; }
  }
}
```

Express's `Request` type has no `user` property, so in strict mode writing `req.user` gives an error. The interface is extended with **declaration merging**. Controllers use the `getAuthUser(req)` helper, which throws 401 if there is no user. So you don't need `!` (the non-null assertion).
