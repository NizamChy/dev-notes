---
title: "Auth middleware আর role check"
summary: "প্রতিটা request এ DB থেকে role পড়া, stale token ঠিক করা, authorize() আর ownership check।"
---

## Token কোথা থেকে

```ts
function extractToken(req: Request) {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7);   // Postman, mobile app
  return req.cookies?.[ACCESS_COOKIE];                         // browser
}
```

## Token valid হলেও DB check কেন?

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

JWT এ `role: "USER"` লেখা। Admin তাকে ORGANIZER বানাল, বা account deactivate করল। শুধু token বিশ্বাস করলে 15 minute পর্যন্ত পুরনো role এ কাজ চলত। এখানে প্রতিটা request এ DB থেকে **current** role আর `isActive` পড়া হয়, তাই change সাথে সাথে কাজে লাগে।

খরচ: প্রতিটা request এ একটা ছোট primary key query। বদলে, pure stateless JWT এর বড় দুর্বলতা (বাতিল করা যায় না) আর থাকে না।

## Stale role: নতুন cookie

```ts
function attach(req, res, resolved, fromCookie) {
  req.user = resolved.user;
  if (resolved.stale && fromCookie) {
    setAccessCookie(res, signAccessToken({ sub: resolved.user.id, role: resolved.user.role, ... }));
  }
}
```

Organizer request approve হলো। Express তো DB থেকে ORGANIZER দেখছে, কিন্তু cookie এর JWT এ এখনো USER। Frontend এর route guard (section 10) cookie পড়ে, তাই `/dashboard/manage` এ ঢুকতে দিত না। তাই role মিলছে না দেখলে server নতুন access cookie বসিয়ে দেয়, আর পরের navigation এ guard নতুন role দেখে।

## authenticate, optionalAuth, authorize

```ts
export const authenticate: RequestHandler = async (req, res, next) => { ... };   // token না থাকলে 401
export const optionalAuth: RequestHandler = async (req, res, next) => { ... };   // থাকলে req.user, না থাকলেও চলবে

export const authorize = (...roles: Role[]): RequestHandler => (req, _res, next) => {
  if (!req.user) throw ApiError.unauthorized();
  if (!roles.includes(req.user.role)) throw ApiError.forbidden();
  next();
};

router.use(authenticate);                                   // এই router এর সব route এ login লাগবে
router.get("/", authorize("ORGANIZER", "ADMIN"), ...);
```

`optionalAuth` public page এ কাজে লাগে, যেমন event list: login থাকলে wishlist এ আছে কিনা দেখানো যায়, না থাকলেও list আসে।

## `req.user` এর type

```ts
declare global {
  namespace Express {
    interface Request { user?: AuthUser; }
  }
}
```

**Declaration merging**: Express এর `Request` type এ `user` field যোগ হয়। Handler এ `currentUser(req)` call করলে non-null `AuthUser` পাওয়া যায়, না থাকলে 401 throw হয়।

## Ownership: 403 না, 404

```ts
const booking = await prisma.booking.findUnique({ where: { id }, include: { event: ... } });
const allowed = booking && (booking.userId === me.id || me.role === "ADMIN" || booking.event.organizerId === me.id);
if (!allowed) throw ApiError.notFound("Booking not found");
```

অন্যের booking id দিলে 403 দিলে বোঝা যেত "এই id তে booking আছে"। 404 দিলে আছে কিনা সেটাও বোঝা যায় না। Role check middleware এ, কিন্তু "এটা তোমার কিনা" check data load করার পর handler এ।
