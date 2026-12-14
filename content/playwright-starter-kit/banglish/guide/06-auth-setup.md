---
title: "Ekbar login: setup project ar storageState"
summary: "Protiti role real UI diye ekbar login kore, cookie jay .auth/*.json e, ar protiti test already signed in obosthay shuru hoy."
---

Protiti test e UI diye login kora slow, ar flaky fail er chance bariye dey. Kit **proti run e proti role ekbar** login kore session reuse kore.

```ts
// tests/setup/auth.setup.ts
setup('log in as customer', async ({ page }) => {
  await loginCustomer(page);
  const state = await page.context().storageState({ path: authFile.customer });
  expect(state.cookies.length, 'a session cookie was saved').toBeGreaterThan(0);
});

setup('log in as admin', async ({ page }) => {
  await loginAdmin(page, env.adminURL);
  const state = await page.context().storageState({ path: authFile.admin });
  expect(state.cookies.length, 'a session cookie was saved').toBeGreaterThan(0);
});
```

## Flow ta

1. `storefront` ar `admin` `dependencies: ['setup']` bole, tai `setup` shob shomoy age chole.
2. Setup real form diye sign in kore, `storageState({ path })` diye browser context er **cookie ar localStorage** save kore.
3. Sheshe `expect` check kore cookie ashole save hoyeche kina. Eta na thakle bhanga login ekta khali file likhe dito, ar porer protiti test confusing error e fail korto.
4. `admin` project config e protiti admin test er jonno `authFile.admin` load kore. Storefront spec `customerTest` diye opt in kore.

## Login helper

```ts
// src/helpers/auth.ts
export async function loginCustomer(page: Page): Promise<void> {
  const signIn = await new SignInPage(page).goto();
  if (env.customer.password) {
    await signIn.signIn(env.customer.email, env.customer.password);
  } else {
    demoFallbackAllowed('CUSTOMER');
    await signIn.demoAccountButton.click();
  }
  await new AccountPage(page).expectLoaded();
}
```

- Password set thakle (`.env` ba CI secret e), credential type kore.
- Na thakle, ar `USE_DEMO_LOGIN` true hole, demo er one-click "demo account" button e click kore. Demo login off thakle clear error throw kore, password set korte bole.
- Login tokhon e "shesh" jokhon account page load hoy. Admin er jonno URL dashboard hoy ar dashboard render hoy porjonto wait kore.
- `loginAdmin` admin URL alada kore ney, karon setup project er `baseURL` holo storefront.

Eki helper ekta real test o use kore (`auth.spec.ts` form diye sign in kore), tai setup ar test ek e login path share kore.

## Jana dorkar

- `.auth/` git-ignored: ete live session cookie thake.
- Sharding e **protiti shard setup chalay**, tai protiti machine er nijer session file thake.
- Notun role: `authFile` e ekta path, `auth.setup.ts` e ekta login step, ar oi `storageState` shoho ekta project ba `customerTest` er moto arekta `test.extend({ storageState })`.
