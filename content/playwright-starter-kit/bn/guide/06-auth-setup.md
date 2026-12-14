---
title: "একবার login: setup project আর storageState"
summary: "প্রতিটা role real UI দিয়ে একবার login করে, cookie যায় .auth/*.json এ, আর প্রতিটা test আগে থেকেই signed in অবস্থায় শুরু হয়।"
---

প্রতিটা test এ UI দিয়ে login করা slow, আর flaky fail এর chance বাড়িয়ে দেয়। Kit **প্রতি run এ প্রতি role একবার** login করে session reuse করে।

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

## Flow টা

1. `storefront` আর `admin` `dependencies: ['setup']` বলে, তাই `setup` সবসময় আগে চলে।
2. Setup real form দিয়ে sign in করে, `storageState({ path })` দিয়ে browser context এর **cookie আর localStorage** save করে।
3. শেষে `expect` check করে cookie আসলেই save হয়েছে কিনা। এটা না থাকলে ভাঙা login একটা খালি file লিখে দিত, আর পরের প্রতিটা test confusing error এ fail করত।
4. `admin` project config এ প্রতিটা admin test এর জন্য `authFile.admin` load করে। Storefront spec `customerTest` দিয়ে opt in করে।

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

- Password set থাকলে (`.env` বা CI secret এ), credential type করে।
- না থাকলে, আর `USE_DEMO_LOGIN` true হলে, demo এর one-click "demo account" button এ click করে। Demo login off থাকলে পরিষ্কার error throw করে, password set করতে বলে।
- Login তখনই "শেষ" যখন account page load হয়। Admin এর জন্য URL dashboard হওয়া আর dashboard render হওয়া পর্যন্ত wait করে।
- `loginAdmin` admin URL আলাদা করে নেয়, কারণ setup project এর `baseURL` হলো storefront।

একই helper একটা real test ও use করে (`auth.spec.ts` form দিয়ে sign in করে), তাই setup আর test একই login path share করে।

## জানা দরকার

- `.auth/` git-ignored: এতে live session cookie থাকে।
- Sharding এ **প্রতিটা shard setup চালায়**, তাই প্রতিটা machine এর নিজের session file থাকে।
- নতুন role: `authFile` এ একটা path, `auth.setup.ts` এ একটা login step, আর ওই `storageState` সহ একটা project বা `customerTest` এর মতো আরেকটা `test.extend({ storageState })`।
