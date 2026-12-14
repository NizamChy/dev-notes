---
title: "PR #1: what was broken, what got fixed"
summary: "Making requests to the live API to see its real shape, then fixing 6 bugs and the UI. The earlier sections show the old code; this section says what's there now."
---

The earlier sections show the project's **original code**, because interview questions will be about that code. This section covers the fixes merged after that (PR #1). In an interview you can say: "I found and fixed bugs in my own project."

## First: seeing the API's real shape

Swagger only had requests, no responses. So I made a test account and used `curl` and a small socket script to see what the server actually sends:

```text
POST /messages            → { _id, conversation, sender, text, createdAt }   // sender = just an id string
GET  .../messages         → { messages: [new → old], hasMore }               // no cursor
     ?before=<message _id>                                                    // a date gives a 500 error
GET  /conversations       → { data: [...] }
     direct: { participant: { _id, name, phone }, lastMessage: { text, sender, createdAt } }
     group:  { name, admins: [ids], participants: [...], lastMessage: {} }   // empty object when there's no message
socket "message:new"      → { id, conversation, sender, text, createdAt: 1797267984625 }  // id, not _id; time is a number
```

> Lesson: even if normalize guesses many keys, it can miss **the key that actually comes**. Instead of guessing, look at a real response once.

## Bug 1: your own messages weren't recognized

`normalizeMessage` looked for `conversationId` in `conversationId / conversation_id / chatId`. The API sends `conversation`. And `sender` is a string, but `getId()` returns `""` when given a string. So `senderId` was empty and `isOwnMessage` was always `false`.

```ts
// fix: a reference can be a string or an object
function getRefId(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  return getId(value);
}

conversationId: getString(value, ["conversationId", ...]) || getRefId(item.conversation ?? item.chat),
senderId:       getString(value, ["senderId", ...])       || getRefId(senderValue),
sender:         isPlainObject(senderValue) ? normalizeUser(senderValue) : undefined,   // no fake user from an id string
```

When a group had `lastMessage: {}`, the old code made an empty message. Now it's `null` if there's no id or text.

## Bug 2: older messages never loaded

The API sends no cursor, so `nextCursor` was always `null`, and even with `hasMore ?? nextCursor`, `getNextPageParam` got `undefined`. Scrolling up did nothing.

```ts
// fix: before = the id of the oldest message in this page
if (hasMore && !nextCursor && messages.length) {
  const oldest = messages.reduce((a, m) => (new Date(m.createdAt) < new Date(a.createdAt) ? m : a));
  nextCursor = oldest.id || null;
}
if (!nextCursor) hasMore = false;
```

The oldest is found by `createdAt` instead of trusting the order, because the API could change the order inside a page.

## Bug 3: messages in the wrong chat (section 8)

Instead of `setQueriesData({ queryKey: ["messages"] })`, it's now `setQueryData(messagesKey(message.conversationId), ...)`. Without the Bug 1 fix this wouldn't have worked either, because `conversationId` was empty.

The cache helpers are now in `lib/chat-cache.ts`, typed:

```ts
export type MessagesData = InfiniteData<MessagePage, string | undefined>;
export function addMessageToCache(old: MessagesData | undefined, message: Message) { ... }
export function bumpConversation(queryClient, message) { /* change lastMessage in the list, move it to the top */ }
```

When a new message comes over the socket, the whole conversation list is no longer refetched: `bumpConversation` puts the last message in the cache and sorts the list. Only if that chat isn't in the list (someone started a new chat) does it invalidate.

## Bug 4: sending made the chat empty

The textbook pattern for optimistic send is `cancelQueries` in `onMutate`. But sending a message right after opening a chat **cancelled the first history fetch**, the cache stayed `undefined`, and with `staleTime: Infinity` it never loaded again. It showed "No messages yet".

```ts
onMutate: ({ text, tempId }) => {
  // no cancelQueries: if there's no history, skip the optimistic add; the fetch brings the message anyway
  queryClient.setQueryData<MessagesData>(key, (old) => addMessageToCache(old, { id: tempId, text, pending: true, ... }));
},
onSuccess: (saved, { tempId }) => {
  queryClient.setQueryData<MessagesData>(key, (old) =>
    addMessageToCache(replaceMessageInCache(old, tempId, saved), saved),   // add it even if there's no temp
  );
  bumpConversation(queryClient, saved);
},
onError: (_e, { tempId }) => { /* remove the temp message; put the text back in the input, show the error */ },
```

> Lesson: before copying a pattern, think about what that step does in **this** app. Here the socket means refetches rarely happen, so the cancel was never needed.

## Bug 5: font and height

```css
--font-sans: var(--font-sans);        /* points to itself → invalid → serif font */
--font-sans: var(--font-geist-sans);  /* fix */
```

And the chat screen had `h-dvh flex-1`. In a column flex, `flex-1` means `flex-basis: 0`, which overrides `height`, so the screen was only as tall as its content. `flex-1` was removed.

## Bug 6: slow group actions

Group mutations returned the `invalidateQueries` promise from `onSuccess`. So the mutation stayed **pending until the refetch finished**, with the button disabled. On a free server that's 2 to 3 seconds. The endpoints return the updated group, so that goes straight into the cache, and the refetch runs in the background:

```ts
onSuccess: (response) => {
  const updated = normalizeConversation(response);
  queryClient.setQueryData<Conversation[]>(CONVERSATIONS_KEY, (list) => list?.map((c) => (c.id === updated.id ? { ...updated, lastMessage: c.lastMessage } : c)));
  void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });   // doesn't wait
},
```

## The improvements from section 11

| Improvement | What was done |
| --- | --- |
| Reconnect | `socket.io.on("reconnect")` invalidates messages and conversations; a "Reconnecting…" banner while offline |
| Optimistic send | Bug 4 above |
| `any` type | `InfiniteData<MessagePage, string \| undefined>` |
| Showing errors | On send failure, the text goes back to the input + an error; "Try again" when the list/messages fail to load |
| Debounce | 300ms debounce inside `useUsers`; you don't show up in your own search results |
| 401 | Axios response interceptor: clears the session, sends you to `/login` |

The lint errors went away too:
- In `useAuth`, instead of the `ready` state and effect, `useSyncExternalStore(subscribe, () => true, () => false)`. `false` on the server, `true` in the browser, no setState in an effect.
- `MessageList` and `MessageInput` now render with `key={conversation.id}`. Switching chats mounts the component fresh, refs and state reset by themselves, so the "reset on chat switch" effect isn't needed.
- Dialogs mount with `open && <Dialog />`, so closing them clears their state.

## UI

- Group info dialog: member list, admin badge; an admin can rename, add, remove and "make admin"; anyone can leave
- Shared `Modal`: closes on Escape and outside click, `role="dialog"`
- Creating a group needs at least 2 others (3+ including yourself)
- Day dividers ("Today", "Yesterday", a date), in groups the name only on others' messages, the time on the last bubble of a run
- A "Sending…" state, the input grows as you type

## How it was tested

With Playwright, 2 to 3 test users at once on the live API: login, scrolling through 40+ messages up to the first one, A sees what B sends, group messages don't leak into a direct chat, creating a group, admin, rename, remove, `/login` on a bad token, and the mobile layout. Bug 4 and Bug 6 were caught while running these tests, not by reading the code.
