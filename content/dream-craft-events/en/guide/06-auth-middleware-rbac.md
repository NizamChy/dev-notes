---
title: "Auth middleware and role checks"
summary: "Reading the role from the DB on every request, fixing a stale token, authorize(), and ownership checks."
---

## Where the token comes from

```ts
function extractToken(req: Request) {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7);   // Postman, mobile app
  return req.cookies?.[ACCESS_COOKIE];                         // browser
}
```

## Why check the DB even when the token is valid?

```ts
async function resolveUser(token: string) {
  let payload;
  try { payload = verifyAccessToken(token); } catch { return null; }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, role: true, email: true, firstName: true, lastName: true, isActive: true },
  });
  if (!user || !user.isActive) return null;
  return { user: { ...user, name: ... }, stale: payload.role !== user.role };
}
```

The JWT says `role: "USER"`. An admin made them an ORGANIZER, or deactivated the account. If we only trusted the token, the old role would keep working for up to 15 minutes. Here the **current** role and `isActive` are read from the DB on every request, so a change takes effect right away.

The cost: one small primary key query per request. In return, the big weakness of a purely stateless JWT (it can't be cancelled) goes away.

## Stale role: a new cookie

```ts
function attach(req, res, resolved, fromCookie) {
  req.user = resolved.user;
  if (resolved.stale && fromCookie) {
    setAccessCookie(res, signAccessToken({ sub: resolved.user.id, role: resolved.user.role, ... }));
  }
}
```

An organizer request was approved. Express sees ORGANIZER in the DB, but the JWT in the cookie still says USER. The frontend's route guard (section 10) reads the cookie, so it would not let the user into `/dashboard/manage`. So when the role doesn't match, the server sets a new access cookie, and on the next navigation the guard sees the new role.

## authenticate, optionalAuth, authorize

```ts
export const authenticate: RequestHandler = async (req, res, next) => { ... };   // 401 if there's no token
export const optionalAuth: RequestHandler = async (req, res, next) => { ... };   // req.user if present, works without it too

export const authorize = (...roles: Role[]): RequestHandler => (req, _res, next) => {
  if (!req.user) throw ApiError.unauthorized();
  if (!roles.includes(req.user.role)) throw ApiError.forbidden();
  next();
};

router.use(authenticate);                                   // every route in this router needs login
router.get("/", authorize("ORGANIZER", "ADMIN"), ...);
```

`optionalAuth` is useful on public pages, like the event list: if the user is logged in, we can show whether an event is in their wishlist, and if not, the list still loads.

## The type of `req.user`

```ts
declare global {
  namespace Express {
    interface Request { user?: AuthUser; }
  }
}
```

**Declaration merging**: this adds a `user` field to Express's `Request` type. In a handler, calling `currentUser(req)` gives a non-null `AuthUser`, and throws 401 if there isn't one.

## Ownership: 404, not 403

```ts
const booking = await prisma.booking.findUnique({ where: { id }, include: { event: ... } });
const allowed = booking && (booking.userId === me.id || me.role === "ADMIN" || booking.event.organizerId === me.id);
if (!allowed) throw ApiError.notFound("Booking not found");
```

If someone passes another user's booking id and gets 403, they learn "a booking exists with this id". With 404, they can't even tell whether it exists. The role check is in middleware, but the "is this yours" check is in the handler, after the data is loaded.
