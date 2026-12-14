---
title: "PR #1: কী ভেঙে ছিল, কী fix হলো"
summary: "Live API তে request করে আসল shape দেখা, তারপর 6 টা bug fix আর UI ঠিক করা। আগের section গুলো পুরনো code দেখায়; এই section বলে এখন কী আছে।"
---

আগের section গুলো project এর **original code** দেখায়, কারণ interview এ ওই code নিয়েই প্রশ্ন আসবে। এই section এ আছে তারপর যে fix গুলো merge হয়েছে (PR #1)। Interview এ বলতে পারো: "নিজের project এ bug খুঁজে fix করেছি।"

## প্রথমে: API এর আসল shape দেখা

Swagger এ শুধু request ছিল, response না। তাই test account বানিয়ে `curl` আর একটা ছোট socket script দিয়ে দেখা হলো server আসলে কী পাঠায়:

```text
POST /messages            → { _id, conversation, sender, text, createdAt }   // sender = শুধু id string
GET  .../messages         → { messages: [নতুন → পুরনো], hasMore }          // কোনো cursor নেই
     ?before=<message _id>                                                    // date দিলে 500 error
GET  /conversations       → { data: [...] }
     direct: { participant: { _id, name, phone }, lastMessage: { text, sender, createdAt } }
     group:  { name, admins: [ids], participants: [...], lastMessage: {} }   // message না থাকলে খালি object
socket "message:new"      → { id, conversation, sender, text, createdAt: 1797267984625 }  // id, _id না; time number
```

> শিক্ষা: normalize এ অনেক key অনুমান করলেও **যে key টা আসলে আসে** সেটা miss হতে পারে। অনুমানের বদলে একবার real response দেখো।

## Bug 1: নিজের message চেনা যেত না

`normalizeMessage` `conversationId` খুঁজত `conversationId / conversation_id / chatId` এ। API পাঠায় `conversation`। আর `sender` একটা string, কিন্তু `getId()` string পেলে `""` দেয়। ফলে `senderId` খালি, `isOwnMessage` সব সময় `false`।

```ts
// fix: string বা object, দুইটাই reference
function getRefId(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  return getId(value);
}

conversationId: getString(value, ["conversationId", ...]) || getRefId(item.conversation ?? item.chat),
senderId:       getString(value, ["senderId", ...])       || getRefId(senderValue),
sender:         isPlainObject(senderValue) ? normalizeUser(senderValue) : undefined,   // id string থেকে fake user না
```

Group এ `lastMessage: {}` আসলে আগের code একটা খালি message বানাত। এখন id বা text না থাকলে `null`।

## Bug 2: পুরনো message কখনো load হতো না

API cursor পাঠায় না, তাই `nextCursor` সব সময় `null`, আর `hasMore ?? nextCursor` থাকলেও `getNextPageParam` `undefined` পেল। উপরে scroll করলে কিছু হতো না।

```ts
// fix: before = এই page এর সবচেয়ে পুরনো message এর id
if (hasMore && !nextCursor && messages.length) {
  const oldest = messages.reduce((a, m) => (new Date(m.createdAt) < new Date(a.createdAt) ? m : a));
  nextCursor = oldest.id || null;
}
if (!nextCursor) hasMore = false;
```

Order এর উপর ভরসা না করে `createdAt` দিয়ে oldest খোঁজা, কারণ page এর ভিতরের order API বদলাতে পারে।

## Bug 3: message ভুল chat এ (section 8)

`setQueriesData({ queryKey: ["messages"] })` এর বদলে এখন `setQueryData(messagesKey(message.conversationId), ...)`। Bug 1 fix না হলে এটাও কাজ করত না, কারণ `conversationId` খালি ছিল।

Cache helper গুলো এখন `lib/chat-cache.ts` এ, typed:

```ts
export type MessagesData = InfiniteData<MessagePage, string | undefined>;
export function addMessageToCache(old: MessagesData | undefined, message: Message) { ... }
export function bumpConversation(queryClient, message) { /* list এ lastMessage বদলাও, উপরে তোলো */ }
```

Socket এ নতুন message আসলে আর পুরো conversation list refetch হয় না: `bumpConversation` cache এ last message বসায় আর list sort করে। List এ ওই chat না থাকলে (কেউ নতুন chat শুরু করল) তখনই শুধু invalidate।

## Bug 4: send করলে chat ফাঁকা

Optimistic send এ textbook pattern হলো `onMutate` এ `cancelQueries`। কিন্তু chat খুলেই message পাঠালে **প্রথম history fetch cancel** হয়ে যেত, cache `undefined` থেকে যেত, আর `staleTime: Infinity` থাকায় আর কখনো load হতো না। "No messages yet" দেখাত।

```ts
onMutate: ({ text, tempId }) => {
  // cancelQueries নেই: history না থাকলে optimistic add skip, fetch নিজেই message আনে
  queryClient.setQueryData<MessagesData>(key, (old) => addMessageToCache(old, { id: tempId, text, pending: true, ... }));
},
onSuccess: (saved, { tempId }) => {
  queryClient.setQueryData<MessagesData>(key, (old) =>
    addMessageToCache(replaceMessageInCache(old, tempId, saved), saved),   // temp না থাকলেও add
  );
  bumpConversation(queryClient, saved);
},
onError: (_e, { tempId }) => { /* temp message সরিয়ে দাও; input এ text ফেরত, error দেখাও */ },
```

> শিক্ষা: pattern copy করার আগে ভাবো, **এই** app এ ওই step টা কী করে। এখানে socket থাকায় refetch প্রায় হয় না, তাই cancel এর দরকারই ছিল না।

## Bug 5: font আর height

```css
--font-sans: var(--font-sans);        /* নিজেকে point করে → invalid → serif font */
--font-sans: var(--font-geist-sans);  /* fix */
```

আর chat screen এ `h-dvh flex-1` ছিল। Column flex এ `flex-1` মানে `flex-basis: 0`, যা `height` কে হারিয়ে দেয়, তাই screen content এর সমান উঁচু হতো। `flex-1` বাদ।

## Bug 6: slow group action

Group mutation `onSuccess` থেকে `invalidateQueries` এর promise return করত। তাই mutation **refetch শেষ না হওয়া পর্যন্ত pending**, button disable। Free server এ এটা 2 থেকে 3 second। Endpoint গুলো updated group ফেরত দেয়, তাই সেটা সোজা cache এ বসানো হয়, refetch background এ:

```ts
onSuccess: (response) => {
  const updated = normalizeConversation(response);
  queryClient.setQueryData<Conversation[]>(CONVERSATIONS_KEY, (list) => list?.map((c) => (c.id === updated.id ? { ...updated, lastMessage: c.lastMessage } : c)));
  void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });   // অপেক্ষা করে না
},
```

## Section 11 এর improvement গুলো

| Improvement | কী করা হলো |
| --- | --- |
| Reconnect | `socket.io.on("reconnect")` এ messages আর conversations invalidate; offline থাকলে "Reconnecting…" banner |
| Optimistic send | উপরে Bug 4 |
| `any` type | `InfiniteData<MessagePage, string \| undefined>` |
| Error দেখানো | Send fail এ input এ text ফেরত + error; list/message load fail এ "Try again" |
| Debounce | `useUsers` এর ভিতরে 300ms debounce; নিজে search result এ আসে না |
| 401 | Axios response interceptor: session clear, `/login` এ পাঠায় |

Lint এর error গুলোও গেল:
- `useAuth` এর `ready` state আর effect এর বদলে `useSyncExternalStore(subscribe, () => true, () => false)`। Server এ `false`, browser এ `true`, effect এ setState লাগে না।
- `MessageList` আর `MessageInput` এখন `key={conversation.id}` দিয়ে render হয়। Chat বদলালে component নতুন করে mount হয়, ref আর state নিজেই reset, তাই "chat বদলালে reset" effect লাগে না।
- Dialog গুলো `open && <Dialog />` দিয়ে mount হয়, তাই বন্ধ করলে state মুছে যায়।

## UI

- Group info dialog: member list, admin badge; admin rename, add, remove, "make admin" করতে পারে; যে কেউ leave করতে পারে
- Shared `Modal`: Escape আর বাইরে click এ বন্ধ, `role="dialog"`
- Group বানাতে কম পক্ষে 2 জন (নিজে সহ 3+)
- দিন ভাগ ("Today", "Yesterday", date), group এ শুধু অন্যের message এ নাম, run এর শেষ bubble এ time
- "Sending…" অবস্থা, input লেখা অনুযায়ী বড় হয়

## কীভাবে test করা হলো

Playwright দিয়ে live API তে 2 থেকে 3 জন test user একসাথে: login, 40+ message এ scroll করে প্রথম message পর্যন্ত, B পাঠালে A দেখে, group message direct chat এ ঢোকে না, group বানানো, admin, rename, remove, ভুল token এ `/login`, আর mobile layout। Bug 4 আর Bug 6 এই test চালাতে গিয়ে ধরা পড়েছে, code পড়ে না।
