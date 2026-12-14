---
title: "Document chara API: normalize.ts"
summary: "Swagger e response er shape nai. Tai API theke ja ashe ta ekta jaygay nijer type e bodlano."
---

Task er Swagger e response body ar status code ichchhe kore deya chilo na. Message er id `id` na `_id`? Sender `sender` na `user`? Cursor `nextCursor` na `next_cursor`? Request kore dekhe bujhte hoyeche.

## Ekta jaygay shob onuman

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

- Input `unknown`, output nishchit `Message` type. Baki app kokhono API er asol shape jane na.
- `??` (nullish coalescing): age je key ta ache seta nao. `||` na, karon `0` ba `""` o valid value hote pare.
- Id shob shomoy `String(...)`. MongoDB te ObjectId, onno jaygay number hote pare. Shob string hole `===` tulona thik kaj kore.

## Response wrapper o alada

```ts
// lib/api/messages.ts
return normalizeMessage(response.data?.message ?? response.data?.data ?? response.data);

// login
const data = response.data?.user ?? response.data?.data?.user ?? response.data?.data ?? response.data;
```

Keu `{ message }` e dey, keu `{ data }` e, keu shorashori. Normalize function shob gulo handle kore.

## Page ar cursor

```ts
export function normalizeMessagePage(value: unknown) {
  const messages = normalizeMessages(value);
  nextCursor = String(object.nextCursor ?? object.next_cursor ?? object.cursor ?? "") || null;
  hasMore = Boolean(object.hasMore ?? object.has_more ?? nextCursor);
  return { messages, nextCursor, hasMore };
}
```

> **PR #1 e dhora porlo:** live API `conversation` ar `sender` (id string) pathay, ar kono cursor pathay na. Upore er kono key ta mile na, tai `conversationId`, `senderId` ar `nextCursor` shob shomoy khali chilo. Dekho section 14.

## Labh ar khoti

**Labh:** API bodlale ba bhul jana thakle shudhu `normalize.ts` thik korlei hoy. Component e `message.sender?.user?._id` er moto jinish chhoriye thake na.

**Khoti:** Ei file 500 line. Onek gulo key onuman, hoyto kokhono ashe na. Bhul shape ashle chupchap `""` hoy, error dey na. Tai `normalizeMessages` id chara message `filter` kore bad dey.

**Aro bhalo upay:** API dekhe nishchit howar por Zod schema:

```ts
const MessageSchema = z.object({ _id: z.string(), sender: z.object({ _id: z.string() }), text: z.string(), createdAt: z.string() })
  .transform((m) => ({ id: m._id, senderId: m.sender._id, text: m.text, createdAt: m.createdAt }));
```

Shape bhul hole shathe shathe porishkar error, ar type schema theke auto. Document chara API te prothome normalize, shape jana gele Zod, eta ekta bhalo kromo.
