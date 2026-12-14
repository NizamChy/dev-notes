---
title: "Chatbot: AI ছাড়া, rule দিয়ে"
summary: "English, বাংলা আর Banglish বোঝে, আর উত্তর সব সময় database থেকে। কোনো external AI API নেই।"
---

```text
POST /api/chat { message, context }
  → nlu.ts:          ভাষা চেনা, intent আর entity (city, date, budget) বের করা   [pure function]
  → chat.service.ts: intent অনুযায়ী Prisma query, উত্তর বানানো
  → { reply, cards, context }
```

## কেন AI না?

- কোনো API key বা খরচ নেই, demo সব সময় চলে।
- Bot **কখনো ভুল তথ্য বানায় না**। দাম, seat, booking status সব DB থেকে আসে। LLM হলে "VIP 500 টাকা" বলে দিতে পারত, আসল দাম 1500।
- পুরোটা unit test করা যায়।

দুর্বলতা: rule এ না থাকলে বোঝে না, তখন `fallback()` help message দেয়।

## ভাষা চেনা

```ts
export function detectLang(raw: string): Lang {
  if (/[ঀ-৿]/.test(raw)) return "bn";                       // বাংলা Unicode block
  const words = normalize(raw).split(" ");
  const hits = words.filter((w) => BANGLISH_SET.has(w)).length;
  const strong = words.some((w) => BANGLISH_SET.has(w) && (w.length >= 4 || w === "ki") && !["taka", "cancel"].includes(w));
  return hits >= 2 || strong ? "banglish" : "en";
}
```

- বাংলা হরফ থাকলে বাংলা।
- না থাকলে Banglish শব্দ গোনা হয় (`ami`, `koto`, `ache`, `kobe` ...)। "er", "na" একা দুর্বল, কারণ English এও আসে। তাই দুইটা hit বা একটা strong hit লাগে।
- `normalize()` বাংলা digit (`৫০০`) কে `500` বানায়, lowercase করে, punctuation বাদ দেয়।

## Entity বের করা

```ts
findCity("dhaka te ki event ache")      // "Dhaka"
findTimeRange("ei weekend e")           // { from: শনিবার, to: রবিবার, key: "weekend" }
findMaxPrice("1000 takar niche")        // 100000 (পয়সা)
findGuests("300 jon lok")               // 300
```

প্রতিটা function pure: input string, output value, কোনো DB বা `Date.now()` না (time `now` parameter হিসেবে আসে)। তাই test এ fixed date দিয়ে "ei weekend" check করা যায়।

## Context: কথা মনে রাখা

```ts
export const contextSchema = z.object({
  lang: z.enum(["en", "bn", "banglish"]).optional(),
  awaiting: z.enum(["guests"]).optional(),
  quote: z.object({ eventType: z.string().max(40), guests: z.number().int().optional(), ... }).optional(),
}).strict();
```

Server কিছু মনে রাখে না (stateless)। Bot উত্তরের সাথে `context` ফেরত দেয়, client পরের message এ সেটা আবার পাঠায়। "Biyer khoroch koto?" → bot "koto jon?" (`awaiting: "guests"`) → user শুধু "300" লিখলেও bot বোঝে।

Client context বদলাতে পারে, তাই `.strict()` Zod schema দিয়ে check। আর context এ শুধু quote এর draft, দাম বা permission কিছু না।

## নিরাপত্তা

- `optionalAuth`: guest ও chat করতে পারে। "Amar booking" জিজ্ঞেস করলে login লাগবে বলে।
- Booking code (`TKT-XXXXXXXX`) দিয়ে খুঁজলে শুধু নিজের booking দেখায়।
- `chatLimiter`: এক minute এ 30 message, কারণ login ছাড়া open endpoint।
- Message `max(500)`।
