---
title: "Axios client আর token"
summary: "একটা Axios instance, interceptor দিয়ে প্রতিটা request এ Bearer token, আর token localStorage এ রাখার লাভ-ক্ষতি।"
---

```ts
// lib/api-client.ts
export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

- **Instance**: baseURL, header আর timeout এক জায়গায়। প্রতিটা call এ `apiClient.get("/users/search")` লিখলেই হয়।
- **Request interceptor**: প্রতিটা request যাওয়ার আগে চলে। Token প্রতিবার `localStorage` থেকে পড়া হয়, তাই login/logout এর পর নতুন instance লাগে না।
- **timeout 15s**: Render এর free server ঘুমিয়ে থাকলে প্রথম request অনেক ধীরে আসে। Timeout ছাড়া request চিরকাল ঝুলে থাকতে পারে।

`fetch` এর বদলে Axios কেন? Interceptor, timeout, JSON auto parse, আর 4xx/5xx এ নিজেই throw করে (`fetch` এ `res.ok` নিজের check করতে হয়)।

## Token কোথায়

```ts
// lib/storage.ts
const TOKEN_KEY = "nexa_chat_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;   // server render এ localStorage নেই
  return localStorage.getItem(TOKEN_KEY);
}
export function clearSession() { removeToken(); removeStoredUser(); }
```

API login এ token **response body** তে দেয়, cookie set করে না, আর অন্য domain এ (onrender.com)। তাই client এ রাখতে হয়।

| | localStorage + Bearer (Nexa Chat) | httpOnly cookie (Dream Craft Events) |
| --- | --- | --- |
| XSS হলে | Script token পড়ে চুরি করতে পারে | Script পড়তে পারে না |
| CSRF | হয় না, browser নিজেই header পাঠায় না | SameSite দিয়ে ঠেকাতে হয় |
| Cross-domain API | সহজ, header লাগিয়ে দাও | Third-party cookie block হয় |
| Socket auth | `auth: { token }` এ দেওয়া যায় | Cookie handshake এ যায় (same origin হলে) |

এখানে backend আমার না, তাই localStorage ই একমাত্র উপায়। নিজের backend হলে httpOnly cookie আর same-origin proxy ভালো (Dream Craft দেখো)। Interview এ এই তুলনাটা বলতে পারলে ভালো।

> `typeof window === "undefined"` check: Next.js client component ও প্রথমে server এ render হয়। ওখানে `localStorage` access করলে crash।

## Logout

```ts
function logout() {
  clearSession();
  queryClient.clear();               // আগের user এর conversation/message cache মোছে
  window.location.href = "/login";   // full reload: socket ও বন্ধ, সব state নতুন
}
```

`router.push` এর বদলে `window.location.href` কেন? পুরো page reload হয়, তাই খোলা socket connection, memory তে থাকা state সব শেষ হয়। Logout এ এটা সহজ আর নিরাপদ।
