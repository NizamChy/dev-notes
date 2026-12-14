---
title: "useAuth: login, current user, hydration"
summary: "Login mutation e token save, /auth/me query, ar server render e localStorage na thakar shomossha."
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
    enabled: ready && hasToken,       // token na thakle request e jay na
    retry: false,                     // 401 bar bar try kore labh nai
  });

  const loginMutation = useMutation({
    mutationFn: (payload: LoginPayload) => login(payload),
    onSuccess: ({ token, user }) => {
      setToken(token);
      setStoredUser(user);
      queryClient.setQueryData(AUTH_QUERY_KEY, user);   // /auth/me abar call korte hoy na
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

## `ready` flag keno?

Server e `hasToken` shob shomoy `false` (localStorage nai). Browser e `true` hote pare. Prothom render e duita alada output dile React **hydration mismatch** error dey.

`ready` prothome `false`, tai server ar browser er prothom render e `isLoading: true`, duijon e spinner dekhay. `useEffect` shudhu browser e chole, tokhon `ready = true` hoy, ar asol obostha dekhay.

Dream Craft Events e eki shomossha `useSyncExternalStore` diye shomadhan kora hoyechilo. Duitai thik. `useSyncExternalStore` e extra state ar render lage na.

> **PR #1 e bodleche:** `ready` state ar effect er bodole `useSyncExternalStore(subscribe, () => true, () => false)`. Kaj eki (server e false, browser e true), kintu effect e setState lage na, tai lint error nai. Dekho section 14.

## Login: phone + name

API te password nai. Phone number diye login, notun number hole API nijei account banay. Tai login form ar register form ek.

## setQueryData bonam invalidate

Login response e user already ache. `setQueryData` diye cache e boshiye dile `/auth/me` er jonno arekta request lage na. Jodi response e user na thakto, tokhon `invalidateQueries` diye refetch korte hoto.

## Route protect

```ts
// ChatLayout.tsx
useEffect(() => {
  if (!authLoading && !isAuthenticated) window.location.href = "/login";
}, [authLoading, isAuthenticated]);

if (authLoading || !isAuthenticated) return <Spinner />;
```

Token localStorage e, tai server (proxy.ts) dekhte pay na. Guard client e, page load er **por**. Mane `/chat` er JS download hoy, tarpor redirect. Eta surokkha na, UX: asol surokkha API er 401.
