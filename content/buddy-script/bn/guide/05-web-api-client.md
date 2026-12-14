---
title: "Web API client: 401 এ চুপচাপ refresh"
summary: "একটা fetch wrapper; একসাথে অনেক 401 একটা refresh call share করে; session সত্যি গেলে /login এ hard redirect।"
---

Web app এ Axios নেই। `apps/web/src/lib/api.ts` এ একটা `request()` function আর প্রতিটা endpoint এর জন্য একটা method সহ `api` object।

```ts
// apps/web/src/lib/api.ts
const res = await fetch(`/api${path}`, { ...init, headers, credentials: "same-origin" });

const isCredentialCall = /^\/auth\/(login|register|refresh|logout)/.test(path);
if (res.status === 401 && retry && !isCredentialCall) {
  const body = await res.clone().json().catch(() => null);
  if (body?.error?.code === "TOKEN_EXPIRED" || body?.error?.code === "UNAUTHORIZED") {
    if (await refreshSession()) return request<T>(path, init, false);
    onSessionLost();
  }
}
```

Flow:

1. Request `401 TOKEN_EXPIRED` পায় (15 মিনিটের JWT শেষ)।
2. `/api/auth/refresh` call; browser নিজেই `bs_rt` cookie পাঠায়।
3. Success: নতুন cookie set, আসল request **একবার** আবার (`retry = false`)।
4. Fail: `onSessionLost()` `window.location.href = "/login?next=..."` করে। ইচ্ছা করে hard navigation, যাতে পুরনো session এর memory তে থাকা সব state মুছে যায়।

Credential endpoint গুলো বাদ, না হলে ভুল password এ refresh loop হতো।

## অনেক 401 এর জন্য একটা refresh

```ts
// apps/web/src/lib/api.ts
// Concurrent 401s share a single refresh call.
let refreshing: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST", credentials: "same-origin" })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => {
      setTimeout(() => (refreshing = null), 0);
    });
  return refreshing;
}
```

Feed, unread count আর suggestion একসাথে fail করলে, সবাই **একই** promise এর জন্য wait করে। এটা না থাকলে তিনটা refresh call race করত; rotation এর কারণে দ্বিতীয়টা already-revoked token পাঠাত। (Multi-tab case server এর 10 sec grace window সামলায়।)

## Error একটা class

OK না হওয়া response `ApiError(status, code, message, details)` হয়। Hook `err.message` toast এ দেখায়; form `details[].path` দিয়ে field এ error বসাতে পারে।

## Relative `/api` এ fetch কেন

Section 1 এর rewrite এর কারণে client শুধু relative path জানে। Client এ base URL env var নেই, CORS preflight নেই, আর `credentials: "same-origin"` দিয়ে cookie যায়।
