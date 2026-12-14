---
title: "Message history: useInfiniteQuery ar cursor"
summary: "30 ta kore message, upore scroll korle aro purono. Cursor pagination, pages flatten, duplicate bad, time diye sort."
---

## Cursor bonam offset

```text
Offset: GET /messages?page=3&limit=30     → "31 theke 60 number row"
Cursor: GET /messages?before=<id>&limit=30 → "ei message er ager 30 ta"
```

Chat e notun message protinoto ashe. Offset e majhe 2 ta notun message ashle page 2 er prothom 2 ta page 1 er shesh 2 tar sathe mile jay (duplicate), ba kichu message baad pore. Cursor ekta nirdishto message theke gone, tai notun message ashleo shift hoy na.

## Hook

```ts
export const messagesKey = (conversationId: string) => ["messages", conversationId] as const;

const query = useInfiniteQuery({
  queryKey: conversationId ? messagesKey(conversationId) : ["messages", "none"],
  queryFn: ({ pageParam }) => getMessages(conversationId!, { limit: 30, before: pageParam }),
  initialPageParam: undefined as string | undefined,   // prothom page: cursor nai = shob cheye notun 30 ta
  getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined),
  enabled: Boolean(conversationId),
  staleTime: 5_000,
});
```

- `pageParam` = cursor. Prothom bar `undefined`.
- `getNextPageParam` `undefined` dile `hasNextPage` false, ar fetch bondho.
- `data.pages` = `[page0 (notun), page1 (aro purono), ...]`. `fetchNextPage()` ekta page jog kore.
- Key te `conversationId`, tai protita chat er alada cache. Chat bodlale ar firle data shathe shathe ashe.
- `enabled`: kono chat select na thakle request jay na.

> **PR #1 e fix:** API asole cursor pathay na, tai `nextCursor` shob shomoy `null` chilo ar purono message load hoto na. Ekhon page er shob cheye purono message er id-i cursor. `staleTime` o ekhon `Infinity`, karon notun message socket diye ashe. Dekho section 14.

## Pages theke ekta list

```ts
const allMessages = query.data?.pages.flatMap((page) => page.messages) ?? [];

const uniqueMessages = allMessages.filter(
  (message, index, array) => array.findIndex((item) => String(item.id) === String(message.id)) === index,
);

const messages = sortMessagesChronologically(uniqueMessages);   // purono → notun
```

**Pages ulto na kore sort keno?** Page er bhitore API notun → purono dey na purono → notun, nishchit chilo na. Shudhu page ulto korle bhitorer order bhul hote parto. `createdAt` diye sort korle order shob shomoy thik.

**Duplicate kothay theke?** Pathano message mutation o cache e boshay, socket o pathay, ar refetch o ane. Tai id diye ekbar e rakha.

> `findIndex` er bhitore `filter` O(n²). 30 to 300 message e somossa nai. Onek boro hole `Set` diye O(n): `const seen = new Set(); filter(m => !seen.has(m.id) && seen.add(m.id))`.

## Date na thakle

```ts
messages
  .map((message, index) => ({ message, index, timestamp: getMessageDate(message)?.getTime() ?? null }))
  .sort((a, b) => {
    if (a.timestamp !== null && b.timestamp !== null) return a.timestamp - b.timestamp;
    if (a.timestamp !== null && b.timestamp === null) return -1;   // date ache → age
    if (a.timestamp === null && b.timestamp !== null) return 1;
    return a.index - b.index;                                      // duitar e nai → ager order
  })
  .map((item) => item.message);
```

Bhul date (`Invalid Date`) er message shesh e jay, crash kore na. Eki millisecond e duita message hole `0` return hoy, ar `Array.prototype.sort` ES2019 theke **stable**, tai ager order thake. UI te message laph dey na.
