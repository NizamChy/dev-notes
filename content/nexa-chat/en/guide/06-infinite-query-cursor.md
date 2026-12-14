---
title: "Message history: useInfiniteQuery and cursor"
summary: "30 messages at a time, scroll up for older ones. Cursor pagination, flattening pages, removing duplicates, sorting by time."
---

## Cursor vs offset

```text
Offset: GET /messages?page=3&limit=30     → "rows 31 to 60"
Cursor: GET /messages?before=<id>&limit=30 → "the 30 before this message"
```

In a chat, new messages arrive all the time. With offset, if 2 new messages arrive in between, the first 2 of page 2 match the last 2 of page 1 (duplicates), or some messages get skipped. A cursor counts from a specific message, so it doesn't shift even when new messages arrive.

## Hook

```ts
export const messagesKey = (conversationId: string) => ["messages", conversationId] as const;

const query = useInfiniteQuery({
  queryKey: conversationId ? messagesKey(conversationId) : ["messages", "none"],
  queryFn: ({ pageParam }) => getMessages(conversationId!, { limit: 30, before: pageParam }),
  initialPageParam: undefined as string | undefined,   // first page: no cursor = the newest 30
  getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined),
  enabled: Boolean(conversationId),
  staleTime: 5_000,
});
```

- `pageParam` = cursor. `undefined` the first time.
- If `getNextPageParam` returns `undefined`, `hasNextPage` is false and fetching stops.
- `data.pages` = `[page0 (newest), page1 (older), ...]`. `fetchNextPage()` adds one page.
- `conversationId` is in the key, so each chat has its own cache. Switch chats and come back, and the data is there right away.
- `enabled`: no request if no chat is selected.

> **Fixed in PR #1:** the API actually sends no cursor, so `nextCursor` was always `null` and older messages never loaded. Now the id of the oldest message in the page is the cursor. `staleTime` is also `Infinity` now, because new messages come over the socket. See section 14.

## One list from the pages

```ts
const allMessages = query.data?.pages.flatMap((page) => page.messages) ?? [];

const uniqueMessages = allMessages.filter(
  (message, index, array) => array.findIndex((item) => String(item.id) === String(message.id)) === index,
);

const messages = sortMessagesChronologically(uniqueMessages);   // old → new
```

**Why sort instead of reversing the pages?** It wasn't certain whether the API returns messages inside a page as new → old or old → new. Just reversing the pages could leave the order inside wrong. Sorting by `createdAt` always gives the right order.

**Where do duplicates come from?** A sent message is put in the cache by the mutation, the socket also sends it, and a refetch brings it too. So we keep each id once.

> `filter` with `findIndex` inside is O(n²). No problem for 30 to 300 messages. If it gets very large, O(n) with a `Set`: `const seen = new Set(); filter(m => !seen.has(m.id) && seen.add(m.id))`.

## When there's no date

```ts
messages
  .map((message, index) => ({ message, index, timestamp: getMessageDate(message)?.getTime() ?? null }))
  .sort((a, b) => {
    if (a.timestamp !== null && b.timestamp !== null) return a.timestamp - b.timestamp;
    if (a.timestamp !== null && b.timestamp === null) return -1;   // has a date → first
    if (a.timestamp === null && b.timestamp !== null) return 1;
    return a.index - b.index;                                      // neither has one → original order
  })
  .map((item) => item.message);
```

Messages with a bad date (`Invalid Date`) go to the end, nothing crashes. If two messages have the same millisecond, it returns `0`, and `Array.prototype.sort` is **stable** since ES2019, so the original order stays. Messages don't jump around in the UI.
