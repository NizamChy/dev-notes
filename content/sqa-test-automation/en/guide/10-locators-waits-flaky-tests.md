---
title: "Locators, assertions, waits and flaky tests"
summary: "Which locator to choose, web-first assertions that retry, why waitForTimeout causes flakiness, and how to debug with traces."
---

## Locator priority

Use what a user (or a screen reader) sees first; fall back to test IDs; avoid CSS/XPath tied to layout.

| Priority | Locator | Example |
| --- | --- | --- |
| 1 | role + name | `page.getByRole('button', { name: 'Place order' })` |
| 2 | label | `page.getByLabel('Phone')` |
| 3 | placeholder / text | `page.getByPlaceholder('Search')`, `page.getByText('Featured Products', { exact: true })` |
| 4 | test id | `page.getByTestId('cart-count')` (`data-testid`) |
| 5 | CSS / XPath | `page.locator('#phone')` – last resort |

**Why:** `div > div:nth-child(3) > button` breaks when a designer adds a wrapper. "The button named Place order" survives redesigns, and if it breaks, it often means a real accessibility bug.

Narrowing down:

```js
page.getByRole('row').filter({ hasText: 'In stock' }).first();
page.getByTestId('order-items').getByRole('row');   // chain inside a container
addButtons.nth(2);                                   // third match
```

`exact: true` stops "Cart" from also matching "Add to Cart".

## Web-first assertions retry

```js
await expect(page).toHaveURL(/\/checkout/);
await expect(locator).toBeVisible();
await expect(locator).toBeEnabled();
await expect(locator).toHaveText('3');
await expect(locator).toHaveValue('Test Customer');
await expect(rows).toHaveCount(2);
```

These keep retrying until they pass or time out (5 s by default). Compare:

```js
// bad: checks once, right now
expect(await cartCount.textContent()).toBe('3');
// good: waits until it becomes 3
await expect(cartCount).toHaveText('3');
```

Actions (`click`, `fill`) also **auto-wait**: the element must be attached, visible, stable, enabled and receive events before Playwright clicks.

## Why `waitForTimeout` is a smell

```js
await button.click();
await page.waitForTimeout(3000);   // "wait for the cart to update"
```

- On a fast day it wastes 3 seconds
- On a slow day 3 seconds is not enough → random failure (a **flaky** test)

Replace it with a condition:

```js
await button.click();
await expect(cartCount).toHaveText('1');
// or wait for the network call that matters
await page.waitForResponse(r => r.url().includes('/api/cart') && r.ok());
```

Fixed sleeps are fine for one thing: slowing a **demo** so people can watch. Keep that in a demo project (`slowMo`), not in the assertions.

## Common causes of flaky tests

| Cause | Fix |
| --- | --- |
| fixed sleeps | web-first assertions / wait for response |
| shared data (two tests edit the same product) | unique data per test, `workers: 1` for shared environments |
| test depends on another test's leftovers | each test sets up its own state |
| animations, toasts covering buttons | assert the toast is gone, or click inside the right container |
| third-party scripts (chat widget, analytics) | block them with `page.route` |
| changing content ("first product") | filter by property, or create the data you need |

## Handling a flaky test

1. Reproduce: `npx playwright test my.spec.js --repeat-each=20`
2. Open the trace of the failed run, see exactly what the page looked like
3. Fix the cause (above); do not just raise timeouts
4. If you cannot fix it today, mark it (`test.fixme`) and open a ticket, so it does not train people to ignore red builds

## Debugging tools

- `--ui` mode: watch every step, pick locators, time-travel
- `--debug`: Playwright Inspector, step one action at a time
- **Trace viewer:** DOM snapshot before/after each action, network, console, source line
- `page.pause()` inside a test to stop and inspect
- Screenshots and video on failure (`screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`)
