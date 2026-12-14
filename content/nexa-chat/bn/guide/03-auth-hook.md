---
title: "useAuth: login, current user, hydration"
summary: "Login mutation এ token save, /auth/me query, আর server render এ localStorage না থাকার সমস্যা।"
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
    enabled: ready && hasToken,       // token না থাকলে request এ যায় না
    retry: false,                     // 401 বার বার try করে লাভ নেই
  });

  const loginMutation = useMutation({
    mutationFn: (payload: LoginPayload) => login(payload),
    onSuccess: ({ token, user }) => {
      setToken(token);
      setStoredUser(user);
      queryClient.setQueryData(AUTH_QUERY_KEY, user);   // /auth/me আবার call করতে হয় না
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

## `ready` flag কেন?

Server এ `hasToken` সব সময় `false` (localStorage নেই)। Browser এ `true` হতে পারে। প্রথম render এ দুইটা আলাদা output দিলে React **hydration mismatch** error দেয়।

`ready` প্রথমে `false`, তাই server আর browser এর প্রথম render এ `isLoading: true`, দুইজনই spinner দেখায়। `useEffect` শুধু browser এ চলে, তখন `ready = true` হয়, আর আসল অবস্থা দেখায়।

Dream Craft Events এ একই সমস্যা `useSyncExternalStore` দিয়ে সমাধান করা হয়েছিল। দুইটাই ঠিক। `useSyncExternalStore` এ extra state আর render লাগে না।

> **PR #1 এ বদলেছে:** `ready` state আর effect এর বদলে `useSyncExternalStore(subscribe, () => true, () => false)`। কাজ একই (server এ false, browser এ true), কিন্তু effect এ setState লাগে না, তাই lint error নেই। Section 14 দেখো।

## Login: phone + name

API তে password নেই। Phone number দিয়ে login, নতুন number হলে API নিজেই account বানায়। তাই login form আর register form এক।

## setQueryData বনাম invalidate

Login response এ user already আছে। `setQueryData` দিয়ে cache এ বসিয়ে দিলে `/auth/me` এর জন্য আরেকটা request লাগে না। যদি response এ user না থাকত, তখন `invalidateQueries` দিয়ে refetch করতে হতো।

## Route protect

```ts
// ChatLayout.tsx
useEffect(() => {
  if (!authLoading && !isAuthenticated) window.location.href = "/login";
}, [authLoading, isAuthenticated]);

if (authLoading || !isAuthenticated) return <Spinner />;
```

Token localStorage এ, তাই server (proxy.ts) দেখতে পায় না। Guard client এ, page load এর **পর**। মানে `/chat` এর JS download হয়, তারপর redirect। এটা সুরক্ষা না, UX: আসল সুরক্ষা API এর 401।
