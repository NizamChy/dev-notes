---
title: "Message history: useInfiniteQuery আর cursor"
summary: "30 টা করে message, উপরে scroll করলে আরও পুরনো। Cursor pagination, pages flatten, duplicate বাদ, time দিয়ে sort।"
---

## Cursor বনাম offset

```text
Offset: GET /messages?page=3&limit=30     → "31 থেকে 60 নম্বর row"
Cursor: GET /messages?before=<id>&limit=30 → "এই message এর আগের 30 টা"
```

Chat এ নতুন message প্রতিনিয়ত আসে। Offset এ মাঝে 2 টা নতুন message আসলে page 2 এর প্রথম 2 টা page 1 এর শেষ 2 টার সাথে মিলে যায় (duplicate), বা কিছু message বাদ পড়ে। Cursor একটা নির্দিষ্ট message থেকে গোনে, তাই নতুন message আসলেও shift হয় না।

## Hook

```ts
export const messagesKey = (conversationId: string) => ["messages", conversationId] as const;

const query = useInfiniteQuery({
  queryKey: conversationId ? messagesKey(conversationId) : ["messages", "none"],
  queryFn: ({ pageParam }) => getMessages(conversationId!, { limit: 30, before: pageParam }),
  initialPageParam: undefined as string | undefined,   // প্রথম page: cursor নেই = সবচেয়ে নতুন 30 টা
  getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined),
  enabled: Boolean(conversationId),
  staleTime: 5_000,
});
```

- `pageParam` = cursor। প্রথমবার `undefined`।
- `getNextPageParam` `undefined` দিলে `hasNextPage` false, আর fetch বন্ধ।
- `data.pages` = `[page0 (নতুন), page1 (আরও পুরনো), ...]`। `fetchNextPage()` একটা page যোগ করে।
- Key তে `conversationId`, তাই প্রতিটা chat এর আলাদা cache। Chat বদলালে আর ফিরলে data সাথে সাথে আসে।
- `enabled`: কোনো chat select না থাকলে request যায় না।

> **PR #1 এ fix:** API আসলে cursor পাঠায় না, তাই `nextCursor` সব সময় `null` ছিল আর পুরনো message load হতো না। এখন page এর সবচেয়ে পুরনো message এর id-ই cursor। `staleTime` ও এখন `Infinity`, কারণ নতুন message socket দিয়ে আসে। Section 14 দেখো।

## Pages থেকে একটা list

```ts
const allMessages = query.data?.pages.flatMap((page) => page.messages) ?? [];

const uniqueMessages = allMessages.filter(
  (message, index, array) => array.findIndex((item) => String(item.id) === String(message.id)) === index,
);

const messages = sortMessagesChronologically(uniqueMessages);   // পুরনো → নতুন
```

**Pages উল্টো না করে sort কেন?** Page এর ভিতরে API নতুন → পুরনো দেয় না পুরনো → নতুন, নিশ্চিত ছিল না। শুধু page উল্টো করলে ভিতরের order ভুল হতে পারত। `createdAt` দিয়ে sort করলে order সব সময় ঠিক।

**Duplicate কোথা থেকে?** পাঠানো message mutation ও cache এ বসায়, socket ও পাঠায়, আর refetch ও আনে। তাই id দিয়ে একবারই রাখা।

> `findIndex` এর ভিতরে `filter` O(n²)। 30 থেকে 300 message এ সমস্যা নেই। অনেক বড় হলে `Set` দিয়ে O(n): `const seen = new Set(); filter(m => !seen.has(m.id) && seen.add(m.id))`।

## Date না থাকলে

```ts
messages
  .map((message, index) => ({ message, index, timestamp: getMessageDate(message)?.getTime() ?? null }))
  .sort((a, b) => {
    if (a.timestamp !== null && b.timestamp !== null) return a.timestamp - b.timestamp;
    if (a.timestamp !== null && b.timestamp === null) return -1;   // date আছে → আগে
    if (a.timestamp === null && b.timestamp !== null) return 1;
    return a.index - b.index;                                      // দুইটারই নেই → আগের order
  })
  .map((item) => item.message);
```

ভুল date (`Invalid Date`) এর message শেষে যায়, crash করে না। একই millisecond এ দুইটা message হলে `0` return হয়, আর `Array.prototype.sort` ES2019 থেকে **stable**, তাই আগের order থাকে। UI তে message লাফ দেয় না।
