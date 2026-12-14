---
title: "API testing এর basics"
summary: "UI এর নিচের API কেন test করবে, status code, response এ কী check, Postman, আর Playwright এর ভেতরে API test।"
---

> UI হলো API এর একটা client। "Create order" API ভুল হলে প্রতিটা client ভুল। API test UI test এর চেয়ে fast আর কম flaky, তাই pyramid এ নিচে বসে।

## কী check করবে

| Check | Example |
| --- | --- |
| status code | create এ `201`, ভুল input এ `400`, token ছাড়া `401` |
| response body | `id` আছে, `total` item এর যোগফলের সমান |
| schema | প্রতিটা field এর type ঠিক, required কিছু miss না |
| header | `Content-Type: application/json` |
| সময় | agreed limit এর মধ্যে response (যেমন 1 s) |
| side effect | `POST /orders` এর পর `GET /orders/:id` সেটা return করে |

## জানা দরকার status code

| Code | মানে |
| --- | --- |
| 200 OK | success |
| 201 Created | resource তৈরি হয়েছে |
| 204 No Content | success, খালি body (প্রায়ই delete) |
| 400 Bad Request | invalid input |
| 401 Unauthorized | login নেই / ভুল token |
| 403 Forbidden | login আছে, permission নেই |
| 404 Not Found | ভুল id বা route |
| 409 Conflict | duplicate (যেমন phone already used) |
| 422 Unprocessable | valid JSON, validation fail |
| 500 Internal Server Error | server bug; user input এর response হিসেবে কখনোই গ্রহণযোগ্য না |

## Method

`GET` read, `POST` create, `PUT` replace, `PATCH` partial update, `DELETE` delete। `GET`, `PUT`, `DELETE` **idempotent** হওয়া উচিত: দুইবার call করলে একবারের মতোই effect।

## Negative API test

- required field miss → 400/422 সহ পরিষ্কার message
- ভুল type (`"quantity": "abc"`)
- token নেই / expired token → 401
- অন্যের order id → 403 বা 404 (কখনোই তার data না)
- বিশাল payload, special character, SQL এর মতো string

## সংক্ষেপে Postman

- **Collection:** save করা request; **environment:** `{{baseUrl}}`, `{{token}}` এর মতো variable
- **Tests tab:** `pm.test("status 201", () => pm.response.to.have.status(201));`
- Request chain: create থেকে `id` variable এ save, get/delete এ use
- **Newman** command line থেকে collection চালায়, তাই CI তে চলে

## Playwright এ API test

```js
import { test, expect } from '@playwright/test';

test('create order via API', async ({ request }) => {
  const res = await request.post('https://api.shop.example.com/orders', {
    data: {
      customer: { name: 'API Customer', phone: '01700000000' },
      items: [{ productId: 101, quantity: 2 }],
    },
  });
  expect(res.status()).toBe(201);
  const body = await res.json();
  expect(body.id).toBeTruthy();
  expect(body.items[0].quantity).toBe(2);
});
```

আরও গোছানো pattern: **API দিয়ে data setup, UI দিয়ে verify।** যেমন `beforeAll` এ API call দিয়ে product বানাও, তারপর storefront সেটা দেখায় কি না test করো। Setup fast, আর UI test শুধু UI check করে।

## UI test এ network দেখা

```js
const [response] = await Promise.all([
  page.waitForResponse(r => r.url().includes('/orders') && r.request().method() === 'POST'),
  page.getByRole('button', { name: /place order/i }).click(),
]);
expect(response.status()).toBe(201);
```

এটা "button এ click হলো" কে "order API 201 দিল" তে পরিণত করে, আরও শক্ত assertion।
