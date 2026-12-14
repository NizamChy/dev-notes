---
title: "Log in once: the setup project and storageState"
summary: "Each role logs in through the real UI once, the cookies go to .auth/*.json, and every test starts already signed in."
---

Logging in through the UI in every test is slow and multiplies the chance of a flaky failure. The kit logs in **once per role per run** and reuses the session.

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

## The flow

1. `storefront` and `admin` declare `dependencies: ['setup']`, so `setup` always runs first.
2. Setup signs in through the real form and saves the browser context's **cookies and localStorage** with `storageState({ path })`.
3. The final `expect` checks that a cookie was really saved. Without it, a broken login could write an empty file and every later test would fail with a confusing error.
4. The `admin` project loads `authFile.admin` in its config for every admin test. Storefront specs opt in with `customerTest`.

## The login helpers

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

- If a password is set (in `.env` or CI secrets), it types the credentials.
- If not, and `USE_DEMO_LOGIN` is true, it clicks the demo's one-click "demo account" button. If demo login is off, it throws a clear error telling you to set the password.
- Login is only "done" when the account page is loaded. For the admin it waits for the URL to be the dashboard and the dashboard to render.
- `loginAdmin` takes the admin URL explicitly because the setup project's `baseURL` is the storefront.

The same helper is reused by a real test (`auth.spec.ts` signs in through the form), so setup and tests share one login path.

## Things to know

- `.auth/` is git-ignored: it holds live session cookies.
- With sharding, **every shard runs setup**, so each machine has its own session file.
- Adding a role: add a path to `authFile`, a login step in `auth.setup.ts`, and either a project with that `storageState` or another `test.extend({ storageState })` like `customerTest`.
