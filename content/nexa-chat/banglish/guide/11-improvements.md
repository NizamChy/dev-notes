---
title: "Ki aro bhalo kora jay"
summary: "Code review er moto: bug, missing feature ar type safety. Beshir bhag PR #1 e kora hoyeche; ki baki ache o ekhane."
---

> Interview e prai jiggesh kore: "Abar banale ki alada korten?" Nijer project er durbolota jana thaka bhalo lokkhon.

> **Obostha:** 1 theke 6 PR #1 e kora hoyeche, 7 er 401 ongsho o. Baki: httpOnly cookie ar virtualization. Ki bhabe kora holo, section 14 e. Niche er list ta original code er review, interview e "ki bodlaben" uttor hishebe kaje lage.

## 1. Bhul chat e message (bug) ✅

Section 8: `setQueriesData({ queryKey: ["messages"] })` shob chat er cache e message boshay. Fix: `setQueryData(messagesKey(message.conversationId), ...)`.

## 2. Reconnect er por harano message ✅

Network 30 second chilo na. Ei shomoy er message socket abar pathay na. Fix:

```ts
socket.io.on("reconnect", () => {          // socket.io = Manager; "reconnect" shudhu abar connect hole, prothom bar na
  queryClient.invalidateQueries({ queryKey: ["messages"] });
  queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
});
```

Reconnect hole messages ar conversations invalidate, REST theke miss kora message chole ashe.

## 3. Optimistic send ✅

Ekhon message dekhay **response er por**. Dhire network e 1 to 2 second kichu dekha jay na.

```ts
onMutate: async ({ text }) => {
  const temp = { id: `temp-${Date.now()}`, text, senderId: me.id, createdAt: new Date().toISOString(), status: "sending" };
  queryClient.setQueryData(key, (old) => addMessageToCache(old, temp));
  return { tempId: temp.id };
},
onError: (_e, _v, ctx) => { /* temp message ke "failed, retry" dekhao */ },
onSuccess: (saved, _v, ctx) => { /* temp id ke saved message diye replace */ },
```

## 4. `any` type ✅

```ts
queryClient.setQueriesData({ queryKey: ["messages"] }, (old: any) => { ... });
```

`InfiniteData<MessagePage>` type dile `old.pages[0].messages` er typo compile e dhora pore:

```ts
import type { InfiniteData } from "@tanstack/react-query";
type MessagePage = { messages: Message[]; nextCursor: string | null; hasMore: boolean };
queryClient.setQueryData<InfiniteData<MessagePage>>(key, (old) => ...);
```

## 5. Error user ke dekhano ✅

Send fail, socket connect fail, duitai shudhu `console.error`. User bhabe message geche. Toast ar message er pashe "failed, retry" lage.

## 6. Search debounce ✅

Section 10: protita key press e request. `useDebounced(search, 300)`.

## 7. Token (401 ✅, cookie baki)

localStorage e token, tai XSS hole churi. Backend nijer hole httpOnly cookie. Token er meyad shesh hole (401) ekhon kichu hoy na: interceptor e 401 dhore logout korano dorkar:

```ts
apiClient.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401) { clearSession(); window.location.href = "/login"; }
  return Promise.reject(error);
});
```

## 8. Lomba list (baki)

Hajar message e shob DOM e thakle scroll dhire hoy. `@tanstack/react-virtual` diye shudhu screen er message render kora jay. Kintu upore load ar scroll position thik rakha virtualization e aro kothin, tai dorkar na hole na.
