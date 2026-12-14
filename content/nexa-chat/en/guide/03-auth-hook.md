---
title: "useAuth: login, current user, hydration"
summary: "Saving the token in the login mutation, the /auth/me query, and the problem of no localStorage during server render."
---

```ts
export const AUTH_QUERY_KEY = ["current-user"];

export function useAuth() {
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);

  const hasToken = typeof window !== "undefined" ? Boolean(getToken()) : false;

  useEffect(() => { setReady(true); }, []);

  const query = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: getCurrentUser,          // GET /auth/me
    enabled: ready && hasToken,       // no request without a token
    retry: false,                     // no point retrying a 401 again and again
  });

  const loginMutation = useMutation({
    mutationFn: (payload: LoginPayload) => login(payload),
    onSuccess: ({ token, user }) => {
      setToken(token);
      setStoredUser(user);
      queryClient.setQueryData(AUTH_QUERY_KEY, user);   // no need to call /auth/me again
    },
  });

  return {
    user: query.data,
    isLoading: !ready || query.isLoading || loginMutation.isPending,
    isAuthenticated: Boolean(ready && hasToken && query.data),
    login: loginMutation.mutateAsync,
    logout,
  };
}
```

## Why the `ready` flag?

On the server `hasToken` is always `false` (no localStorage). In the browser it can be `true`. If the first render gives two different outputs, React throws a **hydration mismatch** error.

`ready` starts as `false`, so the first render on both server and browser has `isLoading: true`, and both show a spinner. `useEffect` runs only in the browser, then `ready = true`, and the real state shows.

In Dream Craft Events the same problem was solved with `useSyncExternalStore`. Both are correct. `useSyncExternalStore` needs no extra state or render.

> **Changed in PR #1:** instead of the `ready` state and effect, `useSyncExternalStore(subscribe, () => true, () => false)`. Same result (`false` on the server, `true` in the browser), but no setState in an effect, so no lint error. See section 14.

## Login: phone + name

The API has no password. You log in with a phone number, and for a new number the API creates the account itself. So the login form and the register form are the same.

## setQueryData vs invalidate

The login response already has the user. Putting it in the cache with `setQueryData` means no extra request for `/auth/me`. If the response didn't include the user, you would have to refetch with `invalidateQueries`.

## Route protection

```ts
// ChatLayout.tsx
useEffect(() => {
  if (!authLoading && !isAuthenticated) window.location.href = "/login";
}, [authLoading, isAuthenticated]);

if (authLoading || !isAuthenticated) return <Spinner />;
```

The token is in localStorage, so the server (proxy.ts) can't see it. The guard is on the client, **after** the page loads. That means the JS for `/chat` downloads, then the redirect happens. This is not security, it's UX: the real security is the API's 401.
