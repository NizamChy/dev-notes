---
title: "Testing: Vitest + supertest"
summary: "Real database er upor 34 ta end-to-end API test, cookie diye login, ar oversell er test."
---

```ts
import request from "supertest";
import { createApp } from "../src/app.js";

const app = createApp();   // port chara, supertest nijei in-memory request pathay
```

## Real DB keno, mock na?

Mock Prisma diye test korle `updateMany where seatsSold <= x` asolei kaj kore kina bujha jay na. Ei project er sobcheye joruri jinish (oversell hoy na, eki token duibar cholbe na) DB er behaviour er upor nirbhor. Tai seed kora real Postgres e test chole.

Khoroch: test er age `npm run db:seed` lage, ar test er banano data `afterAll` e mucte hoy:

```ts
const stamp = Date.now();
const testEmail = `test-${stamp}@example.com`;   // protibar unique, purono run er shathe clash hoy na

afterAll(async () => {
  await prisma.event.deleteMany({ where: { id: { in: createdEventIds } } });
  await prisma.user.deleteMany({ where: { email: testEmail } });
  await prisma.$disconnect();
});
```

## Cookie diye login

```ts
function cookiesOf(res: request.Response): string[] {
  const raw = res.headers["set-cookie"] as unknown as string[] | undefined;
  return (raw ?? []).map((c) => c.split(";")[0]!);    // "access_token=eyJ...; HttpOnly; Path=/" → "access_token=eyJ..."
}

const userCookies = await login("user@dreamcraft.dev");
await request(app).post("/api/bookings").set("Cookie", userCookies).send({ eventId, tier: "VIP", quantity: 2 });
```

Browser ja kore, test o tai kore: login er `Set-Cookie` dhore porer request e `Cookie` header e pathay.

## Oversell test

```ts
it("prevents overselling and updates seat counts", async () => {
  // event e 3 seat
  const b1 = await post("/api/bookings", user,    { eventId, tier: "VIP", quantity: 2 });      // 201 PENDING
  const b2 = await post("/api/bookings", newUser, { eventId, tier: "STANDARD", quantity: 2 }); // 201, seat ekhono dhora hoyni

  expect((await pay(b1, { outcome: "fail" })).status).toBe(402);    // FAILED
  expect((await pay(b1, { outcome: "success" })).status).toBe(200); // PAID, seatsSold 2
  expect((await pay(b1, {})).status).toBe(409);                     // duibar pay hoy na
  expect((await pay(b2, {})).status).toBe(409);                     // 1 seat baki, 2 chay → oversell atkalo

  const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
  expect(event.seatsSold).toBe(2);                                  // DB tei check
});
```

(Code ta chhoto kore dekhano. Asol test e protita call `request(app).post(...).set("Cookie", ...)`.)

Ekta test e puro golpo: fail, retry, double pay, oversell. Shesh e shudhu response na, **DB er asol obostha** check kora hoy.

## Pure function test

```ts
expect(detectLang("Ei mashe ki event ache?")).toBe("banglish");
expect(estimateCost("UP_TO_500", "PHOTOGRAPHY", true)).toBe(...);
```

`nlu.ts` ar `pricing.ts` pure, tai DB chara druto unit test. Logic ke pure function e ber kore rakhar eta boro labh.
