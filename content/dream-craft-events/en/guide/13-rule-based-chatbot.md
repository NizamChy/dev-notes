---
title: "Chatbot: rules, not AI"
summary: "It understands English, Bangla and Banglish, and its answers always come from the database. No external AI API."
---

```text
POST /api/chat { message, context }
  → nlu.ts:          detect the language, extract intent and entities (city, date, budget)   [pure function]
  → chat.service.ts: Prisma query based on the intent, build the reply
  → { reply, cards, context }
```

## Why not AI?

- No API key or cost, so the demo always works.
- The bot **never makes up wrong facts**. Prices, seats and booking status all come from the DB. An LLM might say "VIP is 500 taka" when the real price is 1500.
- The whole thing can be unit tested.

Weakness: if something isn't in the rules, it doesn't understand, and `fallback()` gives a help message.

## Detecting the language

```ts
export function detectLang(raw: string): Lang {
  if (/[ঀ-৿]/.test(raw)) return "bn";                       // Bangla Unicode block
  const words = normalize(raw).split(" ");
  const hits = words.filter((w) => BANGLISH_SET.has(w)).length;
  const strong = words.some((w) => BANGLISH_SET.has(w) && (w.length >= 4 || w === "ki") && !["taka", "cancel"].includes(w));
  return hits >= 2 || strong ? "banglish" : "en";
}
```

- If there are Bangla letters, it's Bangla.
- If not, Banglish words are counted (`ami`, `koto`, `ache`, `kobe` ...). "er" and "na" alone are weak, because they also appear in English. So it needs two hits or one strong hit.
- `normalize()` turns Bangla digits (`৫০০`) into `500`, lowercases, and drops punctuation.

## Extracting entities

```ts
findCity("dhaka te ki event ache")      // "Dhaka"
findTimeRange("ei weekend e")           // { from: Saturday, to: Sunday, key: "weekend" }
findMaxPrice("1000 takar niche")        // 100000 (poisha)
findGuests("300 jon lok")               // 300
```

Each function is pure: input string, output value, no DB or `Date.now()` (the time comes in as a `now` parameter). So tests can check "this weekend" with a fixed date.

## Context: remembering the conversation

```ts
export const contextSchema = z.object({
  lang: z.enum(["en", "bn", "banglish"]).optional(),
  awaiting: z.enum(["guests"]).optional(),
  quote: z.object({ eventType: z.string().max(40), guests: z.number().int().optional(), ... }).optional(),
}).strict();
```

The server remembers nothing (stateless). The bot returns `context` with its reply, and the client sends it back with the next message. "Biyer khoroch koto?" (How much does a wedding cost?) → bot asks "how many people?" (`awaiting: "guests"`) → even if the user writes just "300", the bot understands.

The client can change the context, so it is checked with a `.strict()` Zod schema. And the context holds only the quote draft, never prices or permissions.

## Security

- `optionalAuth`: guests can chat too. If they ask about "my booking", the bot tells them to log in.
- Searching by booking code (`TKT-XXXXXXXX`) shows only your own booking.
- `chatLimiter`: 30 messages per minute, because it's an open endpoint without login.
- Message `max(500)`.
