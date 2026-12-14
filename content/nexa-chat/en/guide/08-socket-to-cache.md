---
title: "From socket event to TanStack Query cache"
summary: "Inserting a new message with setQueriesData, stopping duplicates, and a bug (now fixed): messages in the wrong conversation."
---

## A new message comes in two ways

```text
I sent it:       POST /messages → response (saved message) → put in cache
                 the server also sends it over the socket → "message:new" → tries to put it in the cache again (duplicate!)
Someone else:    only "message:new"
```

## Sent message: setQueryData + invalidate

```ts
onSuccess: (message) => {
  queryClient.setQueryData(messagesKey(conversationId!), (old) => addMessageToCache(old, message));  // show it right away
  queryClient.invalidateQueries({ queryKey: messagesKey(conversationId!) });                        // sync with the server in the background
},
```

With `setQueryData` the message is in the list right away, without waiting for the network. `invalidateQueries` then brings the server's data, so if anything is off, the server's version wins.

## addMessageToCache: duplicate check

```ts
function addMessageToCache(old: any, message: Message) {
  if (!old?.pages?.length) return old;                     // nothing in cache → nothing to do

  const alreadyExists = old.pages.some((page) => page.messages?.some((item) => String(item.id) === String(message.id)));
  if (alreadyExists) return old;                           // same object returned → React doesn't re-render

  const pages = [...old.pages];
  pages[0] = { ...pages[0], messages: [...(pages[0]?.messages ?? []), message] };   // page 0 = newest page
  return { ...old, pages };                                // new object, old one not mutated
}
```

- An infinite query's cache is `{ pages: [...], pageParams: [...] }`. A new message goes into page 0. It gets sorted before display, so the position doesn't matter.
- **Immutable update**: copy `pages`, copy `pages[0]`, copy `messages`. If you `push` into the old array, TanStack Query wouldn't know anything changed.
- If the same id exists, return `old`, so even if it comes through both the mutation and the socket, it shows once.

## Socket handler: `setQueriesData` (plural)

```ts
socket.on("message:new", (payload) => {
  const message = normalizeMessage(payload);
  if (!message.id) return;

  queryClient.setQueriesData({ queryKey: ["messages"] }, (old) => { /* like addMessageToCache */ });
  queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });   // last message and order change in the sidebar
});
```

`setQueryData` updates one exact key. `setQueriesData` takes a **filter**: it updates **all** queries that start with `["messages"]` (`["messages", "a"]`, `["messages", "b"]` ...).

## Bug: message in the wrong chat (fixed in PR #1)

There's a problem here. You opened both chat A and chat B, and both have a cache. A new message arrives in B. The handler puts it into every `["messages"]` cache, so **B's message also shows in A's list**. It stays until a page reload or refetch.

Fix: use the message's `conversationId` to touch only that chat's cache:

```ts
socket.on("message:new", (payload) => {
  const message = normalizeMessage(payload);
  if (!message.id || !message.conversationId) return;

  queryClient.setQueryData(messagesKey(message.conversationId), (old) => addMessageToCache(old, message));
  queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
});
```

Now `addMessageToCache` is shared in both places, and the duplicate logic is in one place. If that chat isn't in the cache (never opened), `old` is undefined and nothing happens. When it's opened later, fresh data comes from REST.

> The fix is now merged. But there was another hidden bug here: `normalizeMessage` didn't read the `conversation` field, so `message.conversationId` was empty. Changing only the key wouldn't have worked either. Both are in section 14.

> You can say this in an interview: "A prefix filter is convenient, but you should only update the key of the resource the data belongs to. That's why the id is in the key."

## Invalidate vs setQueryData: when to use which

| | setQueryData | invalidateQueries |
| --- | --- | --- |
| Speed | Instant | After the network |
| When | You have the new data and know its shape | You don't know what changed, or the logic is complex |
| In this app | New message | Conversation list (last message, order) |
