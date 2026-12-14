---
title: "Locator, assertion, wait আর flaky test"
summary: "কোন locator বাছবে, web-first assertion যা retry করে, waitForTimeout কেন flaky বানায়, আর trace দিয়ে debug।"
---

## Locator এর priority

User (বা screen reader) যা দেখে তা আগে use করো; তারপর test ID; layout এর সাথে বাঁধা CSS/XPath এড়াও।

| Priority | Locator | Example |
| --- | --- | --- |
| 1 | role + name | `page.getByRole('button', { name: 'Place order' })` |
| 2 | label | `page.getByLabel('Phone')` |
| 3 | placeholder / text | `page.getByPlaceholder('Search')`, `page.getByText('Featured Products', { exact: true })` |
| 4 | test id | `page.getByTestId('cart-count')` (`data-testid`) |
| 5 | CSS / XPath | `page.locator('#phone')` – শেষ উপায় |

**কেন:** `div > div:nth-child(3) > button` ভাঙে যখন designer একটা wrapper যোগ করে। "Place order নামের button" redesign এ টিকে থাকে, আর ভাঙলে প্রায়ই মানে একটা আসল accessibility bug।

সরু করা:

```js
page.getByRole('row').filter({ hasText: 'In stock' }).first();
page.getByTestId('order-items').getByRole('row');   // chain inside a container
addButtons.nth(2);                                   // third match
```

`exact: true` "Cart" কে "Add to Cart" এর সাথে match করতে দেয় না।

## Web-first assertion retry করে

```js
await expect(page).toHaveURL(/\/checkout/);
await expect(locator).toBeVisible();
await expect(locator).toBeEnabled();
await expect(locator).toHaveText('3');
await expect(locator).toHaveValue('Test Customer');
await expect(rows).toHaveCount(2);
```

এগুলো pass বা timeout না হওয়া পর্যন্ত retry করে (default 5 s)। তুলনা করো:

```js
// bad: checks once, right now
expect(await cartCount.textContent()).toBe('3');
// good: waits until it becomes 3
await expect(cartCount).toHaveText('3');
```

Action (`click`, `fill`) ও **auto-wait** করে: click এর আগে element attached, visible, stable, enabled আর event নিতে পারছে কি না দেখে।

## `waitForTimeout` কেন খারাপ লক্ষণ

```js
await button.click();
await page.waitForTimeout(3000);   // "wait for the cart to update"
```

- Fast দিনে 3 second নষ্ট
- Slow দিনে 3 second যথেষ্ট না → random failure (**flaky** test)

Condition দিয়ে replace করো:

```js
await button.click();
await expect(cartCount).toHaveText('1');
// or wait for the network call that matters
await page.waitForResponse(r => r.url().includes('/api/cart') && r.ok());
```

Fixed sleep একটা কাজেই ঠিক: **demo** slow করা যাতে মানুষ দেখতে পারে। এটা demo project এ (`slowMo`) রাখো, assertion এ না।

## Flaky test এর common কারণ

| কারণ | Fix |
| --- | --- |
| fixed sleep | web-first assertion / response এর জন্য wait |
| shared data (দুইটা test একই product edit করে) | প্রতিটা test এ unique data, shared environment এ `workers: 1` |
| test অন্য test এর ফেলে যাওয়া data এর উপর নির্ভর | প্রতিটা test নিজের state নিজে setup করে |
| animation, toast button ঢেকে ফেলে | toast চলে গেছে assert করো, বা ঠিক container এর ভেতরে click |
| third-party script (chat widget, analytics) | `page.route` দিয়ে block |
| বদলানো content ("প্রথম product") | property দিয়ে filter, বা দরকারি data নিজে বানাও |

## Flaky test handle করা

1. Reproduce: `npx playwright test my.spec.js --repeat-each=20`
2. Fail করা run এর trace খোলো, page টা ঠিক কেমন ছিল দেখো
3. কারণটা fix করো (উপরে); শুধু timeout বাড়াবে না
4. আজ fix করতে না পারলে mark করো (`test.fixme`) আর ticket খোলো, যাতে মানুষ red build ignore করতে না শেখে

## Debugging tool

- `--ui` mode: প্রতিটা step দেখো, locator বাছো, time-travel
- `--debug`: Playwright Inspector, এক এক action করে step
- **Trace viewer:** প্রতিটা action এর আগে/পরে DOM snapshot, network, console, source line
- Test এর ভেতরে `page.pause()` দিয়ে থেমে inspect
- Failure এ screenshot আর video (`screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`)
