---
title: "API testing basics"
summary: "Why test the API under the UI, status codes, what to check in a response, Postman, and API tests inside Playwright."
---

> The UI is a client of the API. If the "create order" API is wrong, every client is wrong. API tests are faster and less flaky than UI tests, so they sit lower in the pyramid.

## What to check

| Check | Example |
| --- | --- |
| status code | `201` on create, `400` on bad input, `401` without a token |
| response body | `id` exists, `total` equals the sum of items |
| schema | every field has the right type, nothing required is missing |
| headers | `Content-Type: application/json` |
| time | responds under an agreed limit (e.g. 1 s) |
| side effect | after `POST /orders`, `GET /orders/:id` returns it |

## Status codes to know

| Code | Meaning |
| --- | --- |
| 200 OK | success |
| 201 Created | resource created |
| 204 No Content | success, empty body (often delete) |
| 400 Bad Request | invalid input |
| 401 Unauthorized | not logged in / bad token |
| 403 Forbidden | logged in, not allowed |
| 404 Not Found | wrong id or route |
| 409 Conflict | duplicate (e.g. phone already used) |
| 422 Unprocessable | valid JSON, failed validation |
| 500 Internal Server Error | server bug; never acceptable as a response to user input |

## Methods

`GET` read, `POST` create, `PUT` replace, `PATCH` partial update, `DELETE` delete. `GET`, `PUT`, `DELETE` should be **idempotent**: calling twice has the same effect as once.

## Negative API tests

- missing required field → 400/422 with a clear message
- wrong type (`"quantity": "abc"`)
- no token / expired token → 401
- another user's order id → 403 or 404 (never their data)
- huge payload, special characters, SQL-like strings

## Postman in short

- **Collection:** saved requests; **environment:** variables like `{{baseUrl}}`, `{{token}}`
- **Tests tab:** `pm.test("status 201", () => pm.response.to.have.status(201));`
- Chain requests: save `id` from create into a variable, use it in get/delete
- **Newman** runs a collection from the command line, so it can run in CI

## API tests in Playwright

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

A neater pattern: **set up data through the API, verify through the UI**. For example, create a product with an API call in `beforeAll`, then test that the storefront shows it. Fast setup, and the UI test only checks UI.

## Watching the network in UI tests

```js
const [response] = await Promise.all([
  page.waitForResponse(r => r.url().includes('/orders') && r.request().method() === 'POST'),
  page.getByRole('button', { name: /place order/i }).click(),
]);
expect(response.status()).toBe(201);
```

This turns "the button was clicked" into "the order API answered 201", a stronger assertion.
