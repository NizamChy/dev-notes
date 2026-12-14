---
title: "Document ছাড়া API: normalize.ts"
summary: "Swagger এ response এর shape নেই। তাই API থেকে যা আসে তা একটা জায়গায় নিজের type এ বদলানো।"
---

Task এর Swagger এ response body আর status code ইচ্ছে করে দেওয়া ছিল না। Message এর id `id` না `_id`? Sender `sender` না `user`? Cursor `nextCursor` না `next_cursor`? Request করে দেখে বুঝতে হয়েছে।

## একটা জায়গায় সব অনুমান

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

- Input `unknown`, output নিশ্চিত `Message` type। বাকি app কখনো API এর আসল shape জানে না।
- `??` (nullish coalescing): আগে যে key টা আছে সেটা নাও। `||` না, কারণ `0` বা `""` ও valid value হতে পারে।
- Id সব সময় `String(...)`। MongoDB তে ObjectId, অন্য জায়গায় number হতে পারে। সব string হলে `===` তুলনা ঠিক কাজ করে।

## Response wrapper ও আলাদা

```ts
// lib/api/messages.ts
return normalizeMessage(response.data?.message ?? response.data?.data ?? response.data);

// login
const data = response.data?.user ?? response.data?.data?.user ?? response.data?.data ?? response.data;
```

কেউ `{ message }` এ দেয়, কেউ `{ data }` এ, কেউ সরাসরি। Normalize function সবগুলো handle করে।

## Page আর cursor

```ts
export function normalizeMessagePage(value: unknown) {
  const messages = normalizeMessages(value);
  nextCursor = String(object.nextCursor ?? object.next_cursor ?? object.cursor ?? "") || null;
  hasMore = Boolean(object.hasMore ?? object.has_more ?? nextCursor);
  return { messages, nextCursor, hasMore };
}
```

> **PR #1 এ ধরা পড়ল:** live API `conversation` আর `sender` (id string) পাঠায়, আর কোনো cursor পাঠায় না। উপরের কোনো key টাই মেলে না, তাই `conversationId`, `senderId` আর `nextCursor` সব সময় খালি ছিল। Section 14 দেখো।

## লাভ আর ক্ষতি

**লাভ:** API বদলালে বা ভুল জানা থাকলে শুধু `normalize.ts` ঠিক করলেই হয়। Component এ `message.sender?.user?._id` এর মতো জিনিস ছড়িয়ে থাকে না।

**ক্ষতি:** এই file 500 line। অনেকগুলো key অনুমান, হয়তো কখনো আসে না। ভুল shape আসলে চুপচাপ `""` হয়, error দেয় না। তাই `normalizeMessages` id ছাড়া message `filter` করে বাদ দেয়।

**আরও ভালো উপায়:** API দেখে নিশ্চিত হওয়ার পর Zod schema:

```ts
const MessageSchema = z.object({ _id: z.string(), sender: z.object({ _id: z.string() }), text: z.string(), createdAt: z.string() })
  .transform((m) => ({ id: m._id, senderId: m.sender._id, text: m.text, createdAt: m.createdAt }));
```

Shape ভুল হলে সাথে সাথে পরিষ্কার error, আর type schema থেকে auto। Document ছাড়া API তে প্রথমে normalize, shape জানা গেলে Zod, এটা একটা ভালো ক্রম।
