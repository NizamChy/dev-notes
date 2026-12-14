---
title: "Locator, assertion, wait ar flaky test"
summary: "Kon locator bachhbe, web-first assertion ja retry kore, waitForTimeout keno flaky banay, ar trace diye debug."
---

## Locator er priority

User (ba screen reader) ja dekhe ta age use koro; tarpor test ID; layout er shathe bandha CSS/XPath edao.

| Priority | Locator | Example |
| --- | --- | --- |
| 1 | role + name | `page.getByRole('button', { name: 'Place order' })` |
| 2 | label | `page.getByLabel('Phone')` |
| 3 | placeholder / text | `page.getByPlaceholder('Search')`, `page.getByText('Featured Products', { exact: true })` |
| 4 | test id | `page.getByTestId('cart-count')` (`data-testid`) |
| 5 | CSS / XPath | `page.locator('#phone')` – shesh upay |

**Keno:** `div > div:nth-child(3) > button` bhange jokhon designer ekta wrapper jog kore. "Place order name er button" redesign e tike thake, ar bhangle prayi mane ekta asol accessibility bug.

Shoru kora:

```js
page.getByRole('row').filter({ hasText: 'In stock' }).first();
page.getByTestId('order-items').getByRole('row');   // chain inside a container
addButtons.nth(2);                                   // third match
```

`exact: true` "Cart" ke "Add to Cart" er shathe match korte dey na.

## Web-first assertion retry kore

```js
await expect(page).toHaveURL(/\/checkout/);
await expect(locator).toBeVisible();
await expect(locator).toBeEnabled();
await expect(locator).toHaveText('3');
await expect(locator).toHaveValue('Test Customer');
await expect(rows).toHaveCount(2);
```

Egulo pass ba timeout na hoya porjonto retry kore (default 5 s). Tulona koro:

```js
// bad: checks once, right now
expect(await cartCount.textContent()).toBe('3');
// good: waits until it becomes 3
await expect(cartCount).toHaveText('3');
```

Action (`click`, `fill`) o **auto-wait** kore: click er age element attached, visible, stable, enabled ar event nite parche ki na dekhe.

## `waitForTimeout` keno kharap lokkhon

```js
await button.click();
await page.waitForTimeout(3000);   // "wait for the cart to update"
```

- Fast din e 3 second noshto
- Slow din e 3 second jothesto na → random failure (**flaky** test)

Condition diye replace koro:

```js
await button.click();
await expect(cartCount).toHaveText('1');
// or wait for the network call that matters
await page.waitForResponse(r => r.url().includes('/api/cart') && r.ok());
```

Fixed sleep ekta kajei thik: **demo** slow kora jate manush dekhte pare. Eta demo project e (`slowMo`) rakho, assertion e na.

## Flaky test er common karon

| Karon | Fix |
| --- | --- |
| fixed sleep | web-first assertion / response er jonno wait |
| shared data (duita test eki product edit kore) | protita test e unique data, shared environment e `workers: 1` |
| test onno test er fele jaoa data er upor nirbhor | protita test nijer state nije setup kore |
| animation, toast button dheke fele | toast chole geche assert koro, ba thik container er bhetore click |
| third-party script (chat widget, analytics) | `page.route` diye block |
| bodlano content ("prothom product") | property diye filter, ba dorkari data nije banao |

## Flaky test handle kora

1. Reproduce: `npx playwright test my.spec.js --repeat-each=20`
2. Fail kora run er trace kholo, page ta thik kemon chilo dekho
3. Karon ta fix koro (upore); shudhu timeout barabe na
4. Aaj fix korte na parle mark koro (`test.fixme`) ar ticket kholo, jate manush red build ignore korte na shekhe

## Debugging tool

- `--ui` mode: protita step dekho, locator bachho, time-travel
- `--debug`: Playwright Inspector, ek ek action kore step
- **Trace viewer:** protita action er age/pore DOM snapshot, network, console, source line
- Test er bhetore `page.pause()` diye theme inspect
- Failure e screenshot ar video (`screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`)
