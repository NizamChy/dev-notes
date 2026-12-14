---
title: "Axios client ar token"
summary: "Ekta Axios instance, interceptor diye protita request e Bearer token, ar token localStorage e rakhar labh-khoti."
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

- **Instance**: baseURL, header ar timeout ek jaygay. Protita call e `apiClient.get("/users/search")` likhlei hoy.
- **Request interceptor**: protita request jawar age chole. Token protibar `localStorage` theke pora hoy, tai login/logout er por notun instance lage na.
- **timeout 15s**: Render er free server ghumiye thakle prothom request onek dhire ashe. Timeout chara request chirokal jhule thakte pare.

`fetch` er bodole Axios keno? Interceptor, timeout, JSON auto parse, ar 4xx/5xx e nijei throw kore (`fetch` e `res.ok` nijer check korte hoy).

## Token kothay

```ts
// lib/storage.ts
const TOKEN_KEY = "nexa_chat_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;   // server render e localStorage nai
  return localStorage.getItem(TOKEN_KEY);
}
export function clearSession() { removeToken(); removeStoredUser(); }
```

API login e token **response body** te dey, cookie set kore na, ar onno domain e (onrender.com). Tai client e rakhte hoy.

| | localStorage + Bearer (Nexa Chat) | httpOnly cookie (Dream Craft Events) |
| --- | --- | --- |
| XSS hole | Script token pore churi korte pare | Script porte pare na |
| CSRF | Hoy na, browser nijei header pathay na | SameSite diye thekate hoy |
| Cross-domain API | Shohoj, header lagiye dao | Third-party cookie block hoy |
| Socket auth | `auth: { token }` e deya jay | Cookie handshake e jay (same origin hole) |

Ekhane backend amar na, tai localStorage e ekmatro upay. Nijer backend hole httpOnly cookie ar same-origin proxy bhalo (Dream Craft dekho). Interview e ei tulona ta bolte parle bhalo.

> `typeof window === "undefined"` check: Next.js client component o prothome server e render hoy. Okhane `localStorage` access korle crash.

## Logout

```ts
function logout() {
  clearSession();
  queryClient.clear();               // ager user er conversation/message cache mucche
  window.location.href = "/login";   // full reload: socket o bondho, shob state notun
}
```

`router.push` er bodole `window.location.href` keno? Puro page reload hoy, tai khola socket connection, memory te thaka state shob shesh hoy. Logout e eta shohoj ar nirapod.
