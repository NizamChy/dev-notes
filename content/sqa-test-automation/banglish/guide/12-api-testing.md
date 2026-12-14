---
title: "API testing er basics"
summary: "UI er nicher API keno test korbe, status code, response e ki check, Postman, ar Playwright er bhetore API test."
---

> UI holo API er ekta client. "Create order" API bhul hole protita client bhul. API test UI test er cheye fast ar kom flaky, tai pyramid e niche boshe.

## Ki check korbe

| Check | Example |
| --- | --- |
| status code | create e `201`, bhul input e `400`, token chhara `401` |
| response body | `id` ache, `total` item er jogfoler shoman |
| schema | protita field er type thik, required kichu miss na |
| header | `Content-Type: application/json` |
| shomoy | agreed limit er moddhe response (jemon 1 s) |
| side effect | `POST /orders` er por `GET /orders/:id` ta return kore |

## Jana dorkar status code

| Code | Mane |
| --- | --- |
| 200 OK | success |
| 201 Created | resource toiri hoyeche |
| 204 No Content | success, khali body (prayi delete) |
| 400 Bad Request | invalid input |
| 401 Unauthorized | login nai / bhul token |
| 403 Forbidden | login ache, permission nai |
| 404 Not Found | bhul id ba route |
| 409 Conflict | duplicate (jemon phone already used) |
| 422 Unprocessable | valid JSON, validation fail |
| 500 Internal Server Error | server bug; user input er response hishebe kokhonoi grohonjoggo na |

## Method

`GET` read, `POST` create, `PUT` replace, `PATCH` partial update, `DELETE` delete. `GET`, `PUT`, `DELETE` **idempotent** hoya uchit: duibar call korle ekbarer moto-i effect.

## Negative API test

- required field miss → 400/422 shoho porishkar message
- bhul type (`"quantity": "abc"`)
- token nai / expired token → 401
- onner order id → 403 ba 404 (kokhonoi tar data na)
- bishal payload, special character, SQL er moto string

## Shongkhepe Postman

- **Collection:** save kora request; **environment:** `{{baseUrl}}`, `{{token}}` er moto variable
- **Tests tab:** `pm.test("status 201", () => pm.response.to.have.status(201));`
- Request chain: create theke `id` variable e save, get/delete e use
- **Newman** command line theke collection chalay, tai CI te chole

## Playwright e API test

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

Aro gochano pattern: **API diye data setup, UI diye verify.** Jemon `beforeAll` e API call diye product banao, tarpor storefront ta dekhay ki na test koro. Setup fast, ar UI test shudhu UI check kore.

## UI test e network dekha

```js
const [response] = await Promise.all([
  page.waitForResponse(r => r.url().includes('/orders') && r.request().method() === 'POST'),
  page.getByRole('button', { name: /place order/i }).click(),
]);
expect(response.status()).toBe(201);
```

Eta "button e click holo" ke "order API 201 dilo" te porinoto kore, aro shokto assertion.
