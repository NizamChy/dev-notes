---
title: "Socket event থেকে TanStack Query cache"
summary: "setQueriesData দিয়ে নতুন message বসানো, duplicate আটকানো, আর একটা bug (এখন fix): ভুল conversation এ message।"
---

## দুইটা রাস্তায় নতুন message আসে

```text
আমি পাঠালাম:    POST /messages → response (saved message) → cache এ বসাও
                 server socket এও পাঠায় → "message:new" → আবার cache এ বসাতে চায় (duplicate!)
অন্য কেউ:        শুধু "message:new"
```

## পাঠানো message: setQueryData + invalidate

```ts
onSuccess: (message) => {
  queryClient.setQueryData(messagesKey(conversationId!), (old) => addMessageToCache(old, message));  // সাথে সাথে দেখাও
  queryClient.invalidateQueries({ queryKey: messagesKey(conversationId!) });                        // background এ server থেকে মিলিয়ে নাও
},
```

`setQueryData` দিলে network এর অপেক্ষা ছাড়া message সাথে সাথে list এ। `invalidateQueries` পরে server এর data আনে, তাই কিছু ভুল থাকলে server এরটা জেতে।

## addMessageToCache: duplicate check

```ts
function addMessageToCache(old: any, message: Message) {
  if (!old?.pages?.length) return old;                     // cache এ কিছু নেই → কিছু করার নেই

  const alreadyExists = old.pages.some((page) => page.messages?.some((item) => String(item.id) === String(message.id)));
  if (alreadyExists) return old;                           // একই object return → React re-render করে না

  const pages = [...old.pages];
  pages[0] = { ...pages[0], messages: [...(pages[0]?.messages ?? []), message] };   // page 0 = নতুন page
  return { ...old, pages };                                // নতুন object, পুরনো mutate না
}
```

- Infinite query এর cache `{ pages: [...], pageParams: [...] }`। নতুন message page 0 তে যায়। Display এর আগে sort হয়, তাই position নিয়ে চিন্তা নেই।
- **Immutable update**: `pages` copy, `pages[0]` copy, `messages` copy। পুরনো array এ `push` করলে TanStack Query বুঝত না কিছু বদলেছে।
- Same id থাকলে `old` return, তাই mutation আর socket দুইটা path থেকেই আসলেও একবারই দেখায়।

## Socket handler: `setQueriesData` (বহুবচন)

```ts
socket.on("message:new", (payload) => {
  const message = normalizeMessage(payload);
  if (!message.id) return;

  queryClient.setQueriesData({ queryKey: ["messages"] }, (old) => { /* addMessageToCache এর মতো */ });
  queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });   // sidebar এ last message, order বদলায়
});
```

`setQueryData` একটা exact key update করে। `setQueriesData` একটা **filter** নেয়: `["messages"]` দিয়ে শুরু হয় এমন **সব** query (`["messages", "a"]`, `["messages", "b"]` ...) update করে।

## Bug: message ভুল chat এ (PR #1 এ fix)

এখানে একটা সমস্যা আছে। তুমি chat A আর chat B দুইটাই খুলেছ, দুইটারই cache আছে। B তে নতুন message এলো। Handler `["messages"]` এর সব cache এ message টা বসায়, তাই **A এর list এও B এর message** দেখাবে। Page reload বা refetch না হওয়া পর্যন্ত এটা থাকে।

Fix: message এর `conversationId` দিয়ে শুধু ওই chat এর cache:

```ts
socket.on("message:new", (payload) => {
  const message = normalizeMessage(payload);
  if (!message.id || !message.conversationId) return;

  queryClient.setQueryData(messagesKey(message.conversationId), (old) => addMessageToCache(old, message));
  queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
});
```

এখন `addMessageToCache` দুই জায়গায় share হয়, duplicate logic এক জায়গায়। Cache এ ওই chat না থাকলে (কখনো খোলা হয়নি) `old` undefined, কিছু হয় না। পরে খুললে REST থেকে নতুন data আসবে।

> Fix টা এখন merge হয়েছে। তবে এখানে আরেকটা লুকানো bug ছিল: `normalizeMessage` `conversation` field পড়ত না, তাই `message.conversationId` খালি ছিল। শুধু key বদলালেও কাজ করত না। দুইটাই section 14 এ।

> Interview এ এটা বলতে পারো: "Prefix filter সুবিধার, কিন্তু data যে resource এর, শুধু তার key update করতে হয়। Key তে id রাখার কারণই এটা।"

## Invalidate বনাম setQueryData: কখন কোনটা

| | setQueryData | invalidateQueries |
| --- | --- | --- |
| Speed | সাথে সাথে | Network এর পর |
| কখন | নতুন data হাতে আছে, shape জানা | কী বদলেছে জানা নেই, বা logic জটিল |
| এই app এ | নতুন message | Conversation list (last message, order) |
