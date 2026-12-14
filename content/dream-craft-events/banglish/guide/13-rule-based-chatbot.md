---
title: "Chatbot: AI chara, rule diye"
summary: "English, Bangla ar Banglish bujhe, ar uttor shob shomoy database theke. Kono external AI API nai."
---

```text
POST /api/chat { message, context }
  → nlu.ts:          bhasha chena, intent ar entity (city, date, budget) ber kora   [pure function]
  → chat.service.ts: intent onujayi Prisma query, uttor banano
  → { reply, cards, context }
```

## Keno AI na?

- Kono API key ba khoroch nai, demo shob shomoy chole.
- Bot **kokhono bhul tottho banay na**. Dam, seat, booking status shob DB theke ashe. LLM hole "VIP 500 taka" bole dite parto, asol dam 1500.
- Pura ta unit test kora jay.

Durbolota: rule e na thakle bujhe na, tokhon `fallback()` help message dey.

## Bhasha chena

```ts
export function detectLang(raw: string): Lang {
  if (/[ঀ-৿]/.test(raw)) return "bn";                       // Bangla Unicode block
  const words = normalize(raw).split(" ");
  const hits = words.filter((w) => BANGLISH_SET.has(w)).length;
  const strong = words.some((w) => BANGLISH_SET.has(w) && (w.length >= 4 || w === "ki") && !["taka", "cancel"].includes(w));
  return hits >= 2 || strong ? "banglish" : "en";
}
```

- Bangla horof thakle Bangla.
- Na thakle Banglish shobdo gona hoy (`ami`, `koto`, `ache`, `kobe` ...). "er", "na" ekai durbol, karon English e o ashe. Tai duita hit ba ekta strong hit lage.
- `normalize()` Bangla digit (`৫০০`) ke `500` banay, lowercase kore, punctuation bad dey.

## Entity ber kora

```ts
findCity("dhaka te ki event ache")      // "Dhaka"
findTimeRange("ei weekend e")           // { from: shonibar, to: robibar, key: "weekend" }
findMaxPrice("1000 takar niche")        // 100000 (poisha)
findGuests("300 jon lok")               // 300
```

Protita function pure: input string, output value, kono DB ba `Date.now()` na (time `now` parameter hishebe ashe). Tai test e fixed date diye "ei weekend" check kora jay.

## Context: kotha mone rakha

```ts
export const contextSchema = z.object({
  lang: z.enum(["en", "bn", "banglish"]).optional(),
  awaiting: z.enum(["guests"]).optional(),
  quote: z.object({ eventType: z.string().max(40), guests: z.number().int().optional(), ... }).optional(),
}).strict();
```

Server kichu mone rakhe na (stateless). Bot uttor er shathe `context` ferot dey, client porer message e seta abar pathay. "Biyer khoroch koto?" → bot "koto jon?" (`awaiting: "guests"`) → user shudhu "300" likhle o bot bujhe.

Client context bodlate pare, tai `.strict()` Zod schema diye check. Ar context e shudhu quote er draft, dam ba permission kichu na.

## Nirapotta

- `optionalAuth`: guest o chat korte pare. "Amar booking" jiggesh korle login lagbe bole.
- Booking code (`TKT-XXXXXXXX`) diye khujle shudhu nijer booking dekhay.
- `chatLimiter`: ek minute e 30 message, karon login chara open endpoint.
- Message `max(500)`.
