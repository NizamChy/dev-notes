---
title: "কী আরও ভালো করা যায়"
summary: "Code review এর মতো: bug, missing feature আর type safety। Interview এ 'কী বদলাবেন' প্রশ্নের উত্তর।"
---

> Interview এ প্রায়ই জিজ্ঞেস করে: "আবার বানালে কী আলাদা করতেন?" নিজের project এর দুর্বলতা জানা থাকা ভালো লক্ষণ।

## 1. ভুল chat এ message (bug)

Section 8: `setQueriesData({ queryKey: ["messages"] })` সব chat এর cache এ message বসায়। Fix: `setQueryData(messagesKey(message.conversationId), ...)`।

## 2. Reconnect এর পর হারানো message

Network 30 second ছিল না। এই সময়ের message socket আবার পাঠায় না। Fix:

```ts
socket.io.on("reconnect", () => {          // socket.io = Manager; "reconnect" শুধু আবার connect হলে, প্রথমবার না
  queryClient.invalidateQueries({ queryKey: ["messages"] });
  queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
});
```

Reconnect হলে messages আর conversations invalidate, REST থেকে miss করা message চলে আসে।

## 3. Optimistic send

এখন message দেখায় **response এর পর**। ধীর network এ 1 থেকে 2 second কিছু দেখা যায় না।

```ts
onMutate: async ({ text }) => {
  const temp = { id: `temp-${Date.now()}`, text, senderId: me.id, createdAt: new Date().toISOString(), status: "sending" };
  queryClient.setQueryData(key, (old) => addMessageToCache(old, temp));
  return { tempId: temp.id };
},
onError: (_e, _v, ctx) => { /* temp message কে "failed, retry" দেখাও */ },
onSuccess: (saved, _v, ctx) => { /* temp id কে saved message দিয়ে replace */ },
```

## 4. `any` type

```ts
queryClient.setQueriesData({ queryKey: ["messages"] }, (old: any) => { ... });
```

`InfiniteData<MessagePage>` type দিলে `old.pages[0].messages` এর typo compile এ ধরা পড়ে:

```ts
import type { InfiniteData } from "@tanstack/react-query";
type MessagePage = { messages: Message[]; nextCursor: string | null; hasMore: boolean };
queryClient.setQueryData<InfiniteData<MessagePage>>(key, (old) => ...);
```

## 5. Error user কে দেখানো

Send fail, socket connect fail, দুইটাই শুধু `console.error`। User ভাবে message গেছে। Toast আর message এর পাশে "failed, retry" লাগে।

## 6. Search debounce

Section 10: প্রতিটা key press এ request। `useDebounced(search, 300)`।

## 7. Token

localStorage এ token, তাই XSS হলে চুরি। Backend নিজের হলে httpOnly cookie। Token এর মেয়াদ শেষ হলে (401) এখন কিছু হয় না: interceptor এ 401 ধরে logout করানো দরকার:

```ts
apiClient.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401) { clearSession(); window.location.href = "/login"; }
  return Promise.reject(error);
});
```

## 8. লম্বা list

হাজার message এ সব DOM এ থাকলে scroll ধীর হয়। `@tanstack/react-virtual` দিয়ে শুধু screen এর message render করা যায়। কিন্তু উপরে load আর scroll position ঠিক রাখা virtualization এ আরও কঠিন, তাই দরকার না হলে না।
