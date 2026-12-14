---
title: "PR #1: ki bhenge chilo, ki fix holo"
summary: "Live API te request kore asol shape dekha, tarpor 6 ta bug fix ar UI thik kora. Ager section gulo purono code dekhay; ei section bole ekhon ki ache."
---

Ager section gulo project er **original code** dekhay, karon interview e oi code niye-i proshno ashbe. Ei section e ache tarpor je fix gulo merge hoyeche (PR #1). Interview e bolte paro: "Nijer project e bug khuje fix korechi."

## Prothome: API er asol shape dekha

Swagger e shudhu request chilo, response na. Tai test account banie `curl` ar ekta chhoto socket script diye dekha holo server asole ki pathay:

```text
POST /messages            → { _id, conversation, sender, text, createdAt }   // sender = shudhu id string
GET  .../messages         → { messages: [notun → purono], hasMore }          // kono cursor nai
     ?before=<message _id>                                                    // date dile 500 error
GET  /conversations       → { data: [...] }
     direct: { participant: { _id, name, phone }, lastMessage: { text, sender, createdAt } }
     group:  { name, admins: [ids], participants: [...], lastMessage: {} }   // message na thakle khali object
socket "message:new"      → { id, conversation, sender, text, createdAt: 1797267984625 }  // id, _id na; time number
```

> Shikkha: normalize e onek key onuman korleo **je key ta asole ashe** seta miss hote pare. Onuman er bodole ekbar real response dekho.

## Bug 1: nijer message chena jeto na

`normalizeMessage` `conversationId` khujto `conversationId / conversation_id / chatId` e. API pathay `conversation`. Ar `sender` ekta string, kintu `getId()` string pele `""` dey. Fole `senderId` khali, `isOwnMessage` shob shomoy `false`.

```ts
// fix: string ba object, duitai reference
function getRefId(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  return getId(value);
}

conversationId: getString(value, ["conversationId", ...]) || getRefId(item.conversation ?? item.chat),
senderId:       getString(value, ["senderId", ...])       || getRefId(senderValue),
sender:         isPlainObject(senderValue) ? normalizeUser(senderValue) : undefined,   // id string theke fake user na
```

Group e `lastMessage: {}` ashle ager code ekta khali message banato. Ekhon id ba text na thakle `null`.

## Bug 2: purono message kokhono load hoto na

API cursor pathay na, tai `nextCursor` shob shomoy `null`, ar `hasMore ?? nextCursor` thakleo `getNextPageParam` `undefined` pelo. Upore scroll korle kichu hoto na.

```ts
// fix: before = ei page er shob cheye purono message er id
if (hasMore && !nextCursor && messages.length) {
  const oldest = messages.reduce((a, m) => (new Date(m.createdAt) < new Date(a.createdAt) ? m : a));
  nextCursor = oldest.id || null;
}
if (!nextCursor) hasMore = false;
```

Order er upor bhorsha na kore `createdAt` diye oldest khoja, karon page er bhitorer order API bodlate pare.

## Bug 3: message bhul chat e (section 8)

`setQueriesData({ queryKey: ["messages"] })` er bodole ekhon `setQueryData(messagesKey(message.conversationId), ...)`. Bug 1 fix na hole eta-o kaj korto na, karon `conversationId` khali chilo.

Cache helper gulo ekhon `lib/chat-cache.ts` e, typed:

```ts
export type MessagesData = InfiniteData<MessagePage, string | undefined>;
export function addMessageToCache(old: MessagesData | undefined, message: Message) { ... }
export function bumpConversation(queryClient, message) { /* list e lastMessage bodlao, upore tolo */ }
```

Socket e notun message ashle ar puro conversation list refetch hoy na: `bumpConversation` cache e last message boshay ar list sort kore. List e oi chat na thakle (keu notun chat shuru korlo) tokhon-i shudhu invalidate.

## Bug 4: send korle chat faka

Optimistic send e textbook pattern holo `onMutate` e `cancelQueries`. Kintu chat khulei message pathale **prothom history fetch cancel** hoye jeto, cache `undefined` theke jeto, ar `staleTime: Infinity` thakay ar kokhono load hoto na. "No messages yet" dekhato.

```ts
onMutate: ({ text, tempId }) => {
  // cancelQueries nai: history na thakle optimistic add skip, fetch nijei message ane
  queryClient.setQueryData<MessagesData>(key, (old) => addMessageToCache(old, { id: tempId, text, pending: true, ... }));
},
onSuccess: (saved, { tempId }) => {
  queryClient.setQueryData<MessagesData>(key, (old) =>
    addMessageToCache(replaceMessageInCache(old, tempId, saved), saved),   // temp na thakleo add
  );
  bumpConversation(queryClient, saved);
},
onError: (_e, { tempId }) => { /* temp message soriye dao; input e text ferot, error dekhao */ },
```

> Shikkha: pattern copy korar age bhabo, **ei** app e oi step ta ki kore. Ekhane socket thakay refetch prai hoy na, tai cancel er dorkar-i chilo na.

## Bug 5: font ar height

```css
--font-sans: var(--font-sans);        /* nijeke point kore → invalid → serif font */
--font-sans: var(--font-geist-sans);  /* fix */
```

Ar chat screen e `h-dvh flex-1` chilo. Column flex e `flex-1` mane `flex-basis: 0`, ja `height` ke harie dey, tai screen content er soman uchu hoto. `flex-1` bad.

## Bug 6: slow group action

Group mutation `onSuccess` theke `invalidateQueries` er promise return korto. Tai mutation **refetch shesh na howa porjonto pending**, button disable. Free server e eta 2 to 3 second. Endpoint gulo updated group ferot dey, tai seta shoja cache e boshano hoy, refetch background e:

```ts
onSuccess: (response) => {
  const updated = normalizeConversation(response);
  queryClient.setQueryData<Conversation[]>(CONVERSATIONS_KEY, (list) => list?.map((c) => (c.id === updated.id ? { ...updated, lastMessage: c.lastMessage } : c)));
  void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });   // opekkha kore na
},
```

## Section 11 er improvement gulo

| Improvement | Ki kora holo |
| --- | --- |
| Reconnect | `socket.io.on("reconnect")` e messages ar conversations invalidate; offline thakle "Reconnecting…" banner |
| Optimistic send | Upore Bug 4 |
| `any` type | `InfiniteData<MessagePage, string \| undefined>` |
| Error dekhano | Send fail e input e text ferot + error; list/message load fail e "Try again" |
| Debounce | `useUsers` er bhitore 300ms debounce; nije search result e ashe na |
| 401 | Axios response interceptor: session clear, `/login` e pathay |

Lint er error gulo-o gelo:
- `useAuth` er `ready` state ar effect er bodole `useSyncExternalStore(subscribe, () => true, () => false)`. Server e `false`, browser e `true`, effect e setState lage na.
- `MessageList` ar `MessageInput` ekhon `key={conversation.id}` diye render hoy. Chat bodlale component notun kore mount hoy, ref ar state nijei reset, tai "chat bodlale reset" effect lage na.
- Dialog gulo `open && <Dialog />` diye mount hoy, tai bondho korle state muche jay.

## UI

- Group info dialog: member list, admin badge; admin rename, add, remove, "make admin" korte pare; je keu leave korte pare
- Shared `Modal`: Escape ar baire click e bondho, `role="dialog"`
- Group banate kom pokkhe 2 jon (nije shoho 3+)
- Din bhag ("Today", "Yesterday", date), group e shudhu onner message e nam, run er shesh bubble e time
- "Sending…" obostha, input lekha onujayi boro hoy

## Kivabe test kora holo

Playwright diye live API te 2 to 3 jon test user ekshathe: login, 40+ message e scroll kore prothom message porjonto, B pathale A dekhe, group message direct chat e dhoke na, group banano, admin, rename, remove, bhul token e `/login`, ar mobile layout. Bug 4 ar Bug 6 ei test chalate giye dhora poreche, code pore na.
