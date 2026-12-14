---
title: "Axios client and token"
summary: "One Axios instance, a Bearer token on every request through an interceptor, and the pros and cons of keeping the token in localStorage."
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

- **Instance**: baseURL, headers and timeout in one place. Each call just needs `apiClient.get("/users/search")`.
- **Request interceptor**: runs before every request goes out. The token is read from `localStorage` every time, so no new instance is needed after login/logout.
- **timeout 15s**: when Render's free server is asleep, the first request is very slow. Without a timeout a request can hang forever.

Why Axios instead of `fetch`? Interceptors, timeout, automatic JSON parsing, and it throws on 4xx/5xx by itself (with `fetch` you have to check `res.ok` yourself).

## Where the token lives

```ts
// lib/storage.ts
const TOKEN_KEY = "nexa_chat_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;   // no localStorage during server render
  return localStorage.getItem(TOKEN_KEY);
}
export function clearSession() { removeToken(); removeStoredUser(); }
```

At login the API returns the token in the **response body**, it doesn't set a cookie, and it's on another domain (onrender.com). So the client has to store it.

| | localStorage + Bearer (Nexa Chat) | httpOnly cookie (Dream Craft Events) |
| --- | --- | --- |
| If there is XSS | A script can read and steal the token | A script can't read it |
| CSRF | Not possible, the browser doesn't send the header by itself | Has to be blocked with SameSite |
| Cross-domain API | Easy, just add the header | Third-party cookies get blocked |
| Socket auth | Can be passed in `auth: { token }` | Cookie goes with the handshake (if same origin) |

Here the backend isn't mine, so localStorage is the only option. With your own backend, an httpOnly cookie and a same-origin proxy are better (see Dream Craft). It's good to be able to explain this comparison in an interview.

> The `typeof window === "undefined"` check: Next.js client components also render on the server first. Accessing `localStorage` there crashes.

## Logout

```ts
function logout() {
  clearSession();
  queryClient.clear();               // wipes the previous user's conversation/message cache
  window.location.href = "/login";   // full reload: socket closes too, all state is fresh
}
```

Why `window.location.href` instead of `router.push`? The whole page reloads, so the open socket connection and all state in memory are gone. For logout this is simple and safe.
