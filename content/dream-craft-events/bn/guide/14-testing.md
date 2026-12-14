---
title: "Testing: Vitest + supertest"
summary: "Real database এর উপর 34 টা end-to-end API test, cookie দিয়ে login, আর oversell এর test।"
---

```ts
import request from "supertest";
import { createApp } from "../src/app.js";

const app = createApp();   // port ছাড়া, supertest নিজেই in-memory request পাঠায়
```

## Real DB কেন, mock না?

Mock Prisma দিয়ে test করলে `updateMany where seatsSold <= x` আসলেই কাজ করে কিনা বোঝা যায় না। এই project এর সবচেয়ে জরুরি জিনিস (oversell হয় না, একই token দুইবার চলবে না) DB এর behaviour এর উপর নির্ভর করে। তাই seed করা real Postgres এ test চলে।

খরচ: test এর আগে `npm run db:seed` লাগে, আর test এর বানানো data `afterAll` এ মুছতে হয়:

```ts
const stamp = Date.now();
const testEmail = `test-${stamp}@example.com`;   // প্রতিবার unique, পুরনো run এর সাথে clash হয় না

afterAll(async () => {
  await prisma.event.deleteMany({ where: { id: { in: createdEventIds } } });
  await prisma.user.deleteMany({ where: { email: testEmail } });
  await prisma.$disconnect();
});
```

## Cookie দিয়ে login

```ts
function cookiesOf(res: request.Response): string[] {
  const raw = res.headers["set-cookie"] as unknown as string[] | undefined;
  return (raw ?? []).map((c) => c.split(";")[0]!);    // "access_token=eyJ...; HttpOnly; Path=/" → "access_token=eyJ..."
}

const userCookies = await login("user@dreamcraft.dev");
await request(app).post("/api/bookings").set("Cookie", userCookies).send({ eventId, tier: "VIP", quantity: 2 });
```

Browser যা করে, test ও তা-ই করে: login এর `Set-Cookie` ধরে পরের request এ `Cookie` header এ পাঠায়।

## Oversell test

```ts
it("prevents overselling and updates seat counts", async () => {
  // event এ 3 seat
  const b1 = await post("/api/bookings", user,    { eventId, tier: "VIP", quantity: 2 });      // 201 PENDING
  const b2 = await post("/api/bookings", newUser, { eventId, tier: "STANDARD", quantity: 2 }); // 201, seat এখনো ধরা হয়নি

  expect((await pay(b1, { outcome: "fail" })).status).toBe(402);    // FAILED
  expect((await pay(b1, { outcome: "success" })).status).toBe(200); // PAID, seatsSold 2
  expect((await pay(b1, {})).status).toBe(409);                     // দুইবার pay হয় না
  expect((await pay(b2, {})).status).toBe(409);                     // 1 seat বাকি, 2 চায় → oversell আটকাল

  const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
  expect(event.seatsSold).toBe(2);                                  // DB তেই check
});
```

(Code টা ছোট করে দেখানো। আসল test এ প্রতিটা call `request(app).post(...).set("Cookie", ...)`।)

একটা test এ পুরো গল্প: fail, retry, double pay, oversell। শেষে শুধু response না, **DB এর আসল অবস্থা** check করা হয়।

## Pure function test

```ts
expect(detectLang("Ei mashe ki event ache?")).toBe("banglish");
expect(estimateCost("UP_TO_500", "PHOTOGRAPHY", true)).toBe(...);
```

`nlu.ts` আর `pricing.ts` pure, তাই DB ছাড়া দ্রুত unit test। Logic কে pure function এ বের করে রাখার এটা বড় লাভ।
