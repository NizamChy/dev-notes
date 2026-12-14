---
title: "Auth middleware ar role check"
summary: "Protita request e DB theke role pora, stale token thik kora, authorize() ar ownership check."
---

## Token kotha theke

```ts
function extractToken(req: Request) {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7);   // Postman, mobile app
  return req.cookies?.[ACCESS_COOKIE];                         // browser
}
```

## Token valid holeo DB check keno?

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

JWT e `role: "USER"` lekha. Admin take ORGANIZER banalo, ba account deactivate korlo. Shudhu token bishshash korle 15 minute porjonto purono role e kaj cholto. Ekhane protita request e DB theke **current** role ar `isActive` pora hoy, tai change shathe shathe kaje lage.

Khoroch: protita request e ekta chhoto primary key query. Bodole, pure stateless JWT er boro durbolota (batil kora jay na) ar thake na.

## Stale role: notun cookie

```ts
function attach(req, res, resolved, fromCookie) {
  req.user = resolved.user;
  if (resolved.stale && fromCookie) {
    setAccessCookie(res, signAccessToken({ sub: resolved.user.id, role: resolved.user.role, ... }));
  }
}
```

Organizer request approve holo. Express to DB theke ORGANIZER dekhche, kintu cookie er JWT e ekhono USER. Frontend er route guard (section 10) cookie pore, tai `/dashboard/manage` e dhukte dito na. Tai role milche na dekhle server notun access cookie boshiye dey, ar porer navigation e guard notun role dekhe.

## authenticate, optionalAuth, authorize

```ts
export const authenticate: RequestHandler = async (req, res, next) => { ... };   // token na thakle 401
export const optionalAuth: RequestHandler = async (req, res, next) => { ... };   // thakle req.user, na thakle o cholbe

export const authorize = (...roles: Role[]): RequestHandler => (req, _res, next) => {
  if (!req.user) throw ApiError.unauthorized();
  if (!roles.includes(req.user.role)) throw ApiError.forbidden();
  next();
};

router.use(authenticate);                                   // ei router er shob route e login lagbe
router.get("/", authorize("ORGANIZER", "ADMIN"), ...);
```

`optionalAuth` public page e kaje lage, jemon event list: login thakle wishlist e ache kina dekhano jay, na thakle o list ashe.

## `req.user` er type

```ts
declare global {
  namespace Express {
    interface Request { user?: AuthUser; }
  }
}
```

**Declaration merging**: Express er `Request` type e `user` field jog hoy. Handler e `currentUser(req)` call korle non-null `AuthUser` pawa jay, na thakle 401 throw hoy.

## Ownership: 403 na, 404

```ts
const booking = await prisma.booking.findUnique({ where: { id }, include: { event: ... } });
const allowed = booking && (booking.userId === me.id || me.role === "ADMIN" || booking.event.organizerId === me.id);
if (!allowed) throw ApiError.notFound("Booking not found");
```

Onner booking id dile 403 dile bujha jeto "ei id te booking ache". 404 dile ache kina setao bujha jay na. Role check middleware e, kintu "eta tomar kina" check data load korar por handler e.
