---
title: "Socket event theke TanStack Query cache"
summary: "setQueriesData diye notun message boshano, duplicate atkano, ar ekta bug (ekhon fix): bhul conversation e message."
---

## Duita rasta e notun message ashe

```text
Ami pathalam:    POST /messages → response (saved message) → cache e boshao
                 server socket e o pathay → "message:new" → abar cache e boshate chay (duplicate!)
Onno keu:        shudhu "message:new"
```

## Pathano message: setQueryData + invalidate

```ts
onSuccess: (message) => {
  queryClient.setQueryData(messagesKey(conversationId!), (old) => addMessageToCache(old, message));  // shathe shathe dekhao
  queryClient.invalidateQueries({ queryKey: messagesKey(conversationId!) });                        // background e server theke mile nao
},
```

`setQueryData` dile network er opekkha chara message shathe shathe list e. `invalidateQueries` por e server er data ane, tai kichu bhul thakle server er ta jite.

## addMessageToCache: duplicate check

```ts
function addMessageToCache(old: any, message: Message) {
  if (!old?.pages?.length) return old;                     // cache e kichu nai → kichu korar nai

  const alreadyExists = old.pages.some((page) => page.messages?.some((item) => String(item.id) === String(message.id)));
  if (alreadyExists) return old;                           // eki object return → React re-render kore na

  const pages = [...old.pages];
  pages[0] = { ...pages[0], messages: [...(pages[0]?.messages ?? []), message] };   // page 0 = notun page
  return { ...old, pages };                                // notun object, purono mutate na
}
```

- Infinite query er cache `{ pages: [...], pageParams: [...] }`. Notun message page 0 te jay. Display er age sort hoy, tai position niye chinta nai.
- **Immutable update**: `pages` copy, `pages[0]` copy, `messages` copy. Purono array e `push` korle TanStack Query bujhto na kichu bodleche.
- Same id thakle `old` return, tai mutation ar socket duita path thekei ashleo ekbar e dekhay.

## Socket handler: `setQueriesData` (bohuvochon)

```ts
socket.on("message:new", (payload) => {
  const message = normalizeMessage(payload);
  if (!message.id) return;

  queryClient.setQueriesData({ queryKey: ["messages"] }, (old) => { /* addMessageToCache er moto */ });
  queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });   // sidebar e last message, order bodlay
});
```

`setQueryData` ekta exact key update kore. `setQueriesData` ekta **filter** ney: `["messages"]` diye shuru hoy emon **shob** query (`["messages", "a"]`, `["messages", "b"]` ...) update kore.

## Bug: message bhul chat e (PR #1 e fix)

Ekhane ekta shomossha ache. Tumi chat A ar chat B duitai khulecho, duitar e cache ache. B te notun message elo. Handler `["messages"]` er shob cache e message ta boshay, tai **A er list e o B er message** dekhabe. Page reload ba refetch na hoya porjonto eta thake.

Fix: message er `conversationId` diye shudhu oi chat er cache:

```ts
socket.on("message:new", (payload) => {
  const message = normalizeMessage(payload);
  if (!message.id || !message.conversationId) return;

  queryClient.setQueryData(messagesKey(message.conversationId), (old) => addMessageToCache(old, message));
  queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
});
```

Ekhon `addMessageToCache` duijaygay share hoy, duplicate logic ek jaygay. Cache e oi chat na thakle (kokhono khola hoyni) `old` undefined, kichu hoy na. Pore khulle REST theke notun data ashbe.

> Fix ta ekhon merge hoyeche. Tobe ekhane arekta lukano bug chilo: `normalizeMessage` `conversation` field porto na, tai `message.conversationId` khali chilo. Shudhu key bodlale-o kaj korto na. Duita-i section 14 e.

> Interview e eta bolte paro: "Prefix filter shubidhar, kintu data je resource er, shudhu tar key update korte hoy. Key te id rakhar karon e eta."

## Invalidate bonam setQueryData: kokhon kon ta

| | setQueryData | invalidateQueries |
| --- | --- | --- |
| Speed | Shathe shathe | Network er por |
| Kokhon | Notun data hate ache, shape jana | Ki bodleche jana nai, ba logic jotil |
| Ei app e | Notun message | Conversation list (last message, order) |
