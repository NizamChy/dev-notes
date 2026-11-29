---
title: "Auth middleware & RBAC"
summary: "Token extract, 401 vs 403, ownership check kothay, ar req.user er type."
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

| Use | Mane |
| --- | --- |
| `auth()` | Je keu logged in hole cholbe (GET /bookings, cancel) |
| `auth("organizer")` | Shudhu organizer (create/update/delete event) |
| `auth("attendee","organizer")` | Duijonei (booking) |

- **401 vs 403:** 401 mane "tumi ke jani na" (token nai ba bhul). 403 mane "tumi ke jani, kintu tomar onumoti nai".
- **RBAC** mane Role-Based Access Control: route e role list deya thake, middleware token er role milay.
- **Ownership** check (nijer event kina) middleware e hoy na, service e hoy. Karon tar jonno DB theke event porte hoy. Spec er order: age **404** (ache kina), tarpor **403** (tomar kina).

## req.user er type (types/express.d.ts)

```ts
declare global {
  namespace Express {
    interface Request { user?: JwtUserPayload; }
  }
}
```

Express er `Request` type e `user` property nai, tai strict mode e `req.user` likhle error dey. **Declaration merging** diye interface ta extend kora hoyeche. Controller e `getAuthUser(req)` helper use kora hoy, ja user na thakle 401 throw kore. Fole `!` (non-null assertion) dorkar hoy na.
