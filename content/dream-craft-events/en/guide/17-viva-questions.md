---
title: "What they might ask in the viva"
summary: "16 likely questions and the key points of each answer. You can practice them with the flashcards."
---

| Question | Key points of the answer |
| --- | --- |
| Why doesn't the browser call Express directly? | Next.js rewrite → same origin → first-party cookie, no CORS preflight, proxy.ts can read the cookie |
| Why two tokens? | Access is short-lived (because it can't be revoked); refresh is long-lived, in the DB, can be revoked |
| Why keep the token in a cookie and not localStorage? | httpOnly → JS can't read it → can't be stolen through XSS |
| Why isn't the refresh token stored plain in the DB? | Even if the DB leaks, nobody can log in; it's 48 random bytes, so HMAC is enough instead of bcrypt |
| What if a revoked refresh token comes back? | Theft detected → revoke all of the user's refresh tokens |
| The JWT is valid, so why read the role from the DB? | Role changes/deactivation apply right away, no 15 min wait |
| Why 404 and not 403 for someone else's booking id? | 403 reveals the booking exists; 404 reveals nothing |
| Why are seats reduced at payment, not at booking? | Unpaid bookings won't hold seats and make the event "sold out" |
| How is overselling prevented? | `updateMany where seatsSold <= total - qty` + `count === 0` → 409, transaction rollback |
| What if someone pays twice? | Booking update `where status in [PENDING, FAILED]` → the second gets count 0 → 409 |
| Why isn't the order price taken from the client? | It can be changed in DevTools; the server takes the price from the DB |
| What if the order status goes the wrong way? | `transitions` map; 400 if not allowed |
| Why `res.locals` and not `req.query`? | In Express 5, `req.query` is a read-only getter |
| Why are images in the DB and not on disk? | Vercel's filesystem is ephemeral; sharp makes a small WebP |
| What if 5 dashboard queries get a 401 at once? | One refresh promise is shared; otherwise rotation reuse detection would log the user out |
| Why the unpooled URL for migrations? | Advisory locks/long transactions don't work properly in PgBouncer transaction mode |
