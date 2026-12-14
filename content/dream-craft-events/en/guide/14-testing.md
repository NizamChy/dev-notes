---
title: "Testing: Vitest + supertest"
summary: "34 end-to-end API tests on a real database, login with cookies, and the oversell test."
---

```ts
import request from "supertest";
import { createApp } from "../src/app.js";

const app = createApp();   // no port, supertest sends in-memory requests itself
```

## Why a real DB, not a mock?

If you test with a mocked Prisma, you can't tell whether `updateMany where seatsSold <= x` actually works. The most important things in this project (no oversell, the same token can't be used twice) depend on how the DB behaves. So tests run on a real, seeded Postgres.

The cost: you need `npm run db:seed` before testing, and data created by tests has to be deleted in `afterAll`:

```ts
const stamp = Date.now();
const testEmail = `test-${stamp}@example.com`;   // unique every time, doesn't clash with an old run

afterAll(async () => {
  await prisma.event.deleteMany({ where: { id: { in: createdEventIds } } });
  await prisma.user.deleteMany({ where: { email: testEmail } });
  await prisma.$disconnect();
});
```

## Login with cookies

```ts
function cookiesOf(res: request.Response): string[] {
  const raw = res.headers["set-cookie"] as unknown as string[] | undefined;
  return (raw ?? []).map((c) => c.split(";")[0]!);    // "access_token=eyJ...; HttpOnly; Path=/" → "access_token=eyJ..."
}

const userCookies = await login("user@dreamcraft.dev");
await request(app).post("/api/bookings").set("Cookie", userCookies).send({ eventId, tier: "VIP", quantity: 2 });
```

The test does what the browser does: it takes the `Set-Cookie` from login and sends it in the `Cookie` header of the next request.

## The oversell test

```ts
it("prevents overselling and updates seat counts", async () => {
  // event has 3 seats
  const b1 = await post("/api/bookings", user,    { eventId, tier: "VIP", quantity: 2 });      // 201 PENDING
  const b2 = await post("/api/bookings", newUser, { eventId, tier: "STANDARD", quantity: 2 }); // 201, seats not held yet

  expect((await pay(b1, { outcome: "fail" })).status).toBe(402);    // FAILED
  expect((await pay(b1, { outcome: "success" })).status).toBe(200); // PAID, seatsSold 2
  expect((await pay(b1, {})).status).toBe(409);                     // can't pay twice
  expect((await pay(b2, {})).status).toBe(409);                     // 1 seat left, wants 2 → oversell blocked

  const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
  expect(event.seatsSold).toBe(2);                                  // checked in the DB itself
});
```

(The code is shortened here. In the real test every call is `request(app).post(...).set("Cookie", ...)`.)

One test tells the whole story: fail, retry, double pay, oversell. At the end it checks not just the response but **the real state of the DB**.

## Pure function tests

```ts
expect(detectLang("Ei mashe ki event ache?")).toBe("banglish");
expect(estimateCost("UP_TO_500", "PHOTOGRAPHY", true)).toBe(...);
```

`nlu.ts` and `pricing.ts` are pure, so they get fast unit tests without a DB. This is a big benefit of pulling logic out into pure functions.
