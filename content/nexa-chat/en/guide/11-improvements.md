---
title: "What could be better"
summary: "Like a code review: bugs, missing features and type safety. Most of it was done in PR #1; what's still left is here too."
---

> Interviews often ask: "If you built it again, what would you do differently?" Knowing your own project's weak spots is a good sign.

> **Status:** 1 to 6 were done in PR #1, and the 401 part of 7 too. Still left: httpOnly cookie and virtualization. How it was done is in section 14. The list below is a review of the original code, useful as the "what would you change" answer in an interview.

## 1. Message in the wrong chat (bug) ✅

Section 8: `setQueriesData({ queryKey: ["messages"] })` puts the message into every chat's cache. Fix: `setQueryData(messagesKey(message.conversationId), ...)`.

## 2. Lost messages after reconnect ✅

The network was gone for 30 seconds. The socket doesn't resend messages from that time. Fix:

```ts
socket.io.on("reconnect", () => {          // socket.io = Manager; "reconnect" fires only on reconnecting, not the first time
  queryClient.invalidateQueries({ queryKey: ["messages"] });
  queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
});
```

On reconnect, messages and conversations are invalidated, and the missed messages come in from REST.

## 3. Optimistic send ✅

Right now a message shows **after the response**. On a slow network nothing shows for 1 to 2 seconds.

```ts
onMutate: async ({ text }) => {
  const temp = { id: `temp-${Date.now()}`, text, senderId: me.id, createdAt: new Date().toISOString(), status: "sending" };
  queryClient.setQueryData(key, (old) => addMessageToCache(old, temp));
  return { tempId: temp.id };
},
onError: (_e, _v, ctx) => { /* show the temp message as "failed, retry" */ },
onSuccess: (saved, _v, ctx) => { /* replace the temp id with the saved message */ },
```

## 4. `any` type ✅

```ts
queryClient.setQueriesData({ queryKey: ["messages"] }, (old: any) => { ... });
```

With the `InfiniteData<MessagePage>` type, a typo in `old.pages[0].messages` is caught at compile time:

```ts
import type { InfiniteData } from "@tanstack/react-query";
type MessagePage = { messages: Message[]; nextCursor: string | null; hasMore: boolean };
queryClient.setQueryData<InfiniteData<MessagePage>>(key, (old) => ...);
```

## 5. Showing errors to the user ✅

Send failure and socket connect failure both only do `console.error`. The user thinks the message went through. A toast and a "failed, retry" next to the message are needed.

## 6. Search debounce ✅

Section 10: a request on every key press. `useDebounced(search, 300)`.

## 7. Token (401 ✅, cookie still to do)

The token is in localStorage, so XSS can steal it. With your own backend, use an httpOnly cookie. When the token expires (401), nothing happens right now: the interceptor needs to catch 401 and log out:

```ts
apiClient.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401) { clearSession(); window.location.href = "/login"; }
  return Promise.reject(error);
});
```

## 8. Long lists (still to do)

With thousands of messages all in the DOM, scrolling gets slow. `@tanstack/react-virtual` can render only the messages on screen. But loading on top and keeping the scroll position right is harder with virtualization, so don't do it unless needed.
