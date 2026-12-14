---
title: "An API without docs: normalize.ts"
summary: "Swagger has no response shapes. So whatever comes from the API is converted to our own types in one place."
---

The task's Swagger deliberately left out response bodies and status codes. Is a message's id `id` or `_id`? Is the sender `sender` or `user`? Is the cursor `nextCursor` or `next_cursor`? I had to find out by making requests.

## All guesses in one place

```ts
export function normalizeMessage(value: unknown): Message {
  const item = value && typeof value === "object" ? (value as Record<string, unknown>) : {};

  const senderValue = item.sender ?? item.user ?? item.author ?? item.from;
  const senderId =
    getString(value, ["senderId", "sender_id", "userId", "authorId", "fromId"]) || getId(senderValue);

  const createdAt = normalizeDate(item.createdAt ?? item.created_at ?? item.timestamp ?? ...);
  ...
  return { id, conversationId, senderId, sender, text, createdAt };
}

function getId(value: unknown): string {
  const item = value as Record<string, unknown>;
  return String(item.id ?? item._id ?? item.userId ?? item.conversationId ?? "");
}
```

- Input is `unknown`, output is a definite `Message` type. The rest of the app never knows the API's real shape.
- `??` (nullish coalescing): take the first key that exists. Not `||`, because `0` or `""` can also be valid values.
- Ids are always `String(...)`. In MongoDB they're ObjectIds, elsewhere they can be numbers. If they're all strings, `===` comparison works correctly.

## Response wrappers differ too

```ts
// lib/api/messages.ts
return normalizeMessage(response.data?.message ?? response.data?.data ?? response.data);

// login
const data = response.data?.user ?? response.data?.data?.user ?? response.data?.data ?? response.data;
```

Some return it in `{ message }`, some in `{ data }`, some directly. The normalize functions handle all of them.

## Pages and cursor

```ts
export function normalizeMessagePage(value: unknown) {
  const messages = normalizeMessages(value);
  nextCursor = String(object.nextCursor ?? object.next_cursor ?? object.cursor ?? "") || null;
  hasMore = Boolean(object.hasMore ?? object.has_more ?? nextCursor);
  return { messages, nextCursor, hasMore };
}
```

> **Caught in PR #1:** the live API sends `conversation` and `sender` (an id string), and sends no cursor at all. None of the keys above matched, so `conversationId`, `senderId` and `nextCursor` were always empty. See section 14.

## Pros and cons

**Pros:** If the API changes or something was misunderstood, fixing `normalize.ts` is enough. Things like `message.sender?.user?._id` aren't scattered across components.

**Cons:** This file is 500 lines. Many keys are guesses and may never show up. If a wrong shape comes in, it silently becomes `""` without an error. That's why `normalizeMessages` uses `filter` to drop messages without an id.

**A better way:** once you're sure about the API, a Zod schema:

```ts
const MessageSchema = z.object({ _id: z.string(), sender: z.object({ _id: z.string() }), text: z.string(), createdAt: z.string() })
  .transform((m) => ({ id: m._id, senderId: m.sender._id, text: m.text, createdAt: m.createdAt }));
```

If the shape is wrong you get a clear error right away, and the type comes from the schema automatically. For an API without docs, normalize first, then Zod once the shape is known. That's a good order.
