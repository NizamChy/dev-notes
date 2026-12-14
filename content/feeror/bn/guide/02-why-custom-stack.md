---
title: "Medusa না নিয়ে নিজের Next.js stack কেন"
summary: "ADR 0001: free tier hosting, cold start, আর নিজে commerce বানানোর দাম।"
---

Repo-তে decision গুলো `docs/adr/`-এ রাখা। প্রথম ADR টা সবচেয়ে বড় choice টা ব্যাখ্যা করে।

## সমস্যা

Feeror-এর দরকার ছিল storefront, admin, আর বাংলাদেশের মতো commerce (COD, bKash, SSLCommerz, local courier), সব **free tier hosting**-এ।

প্রথমে Medusa v2 ভাবা হয়েছিল। এটা শক্তিশালী headless commerce engine, admin-ও ready। কিন্তু:

- এটা **সবসময় চালু থাকা Node server** হিসেবে চলে, আর Redis চায়।
- Free tier-এ (Render, Koyeb, Railway trial) এমন server **idle থাকলে ঘুমিয়ে পড়ে**।
- ঘুমের পর প্রথম visitor-কে **30 থেকে 60 second** wait করতে হয়। Shop-এর জন্য ওই visitor চলে যাবে।

## Decision

```text
apps/web + apps/admin   Next.js 16 on Vercel (serverless, no sleep)
packages/db             Drizzle ORM over Neon serverless PostgreSQL
shared packages         pricing, stock, orders
```

Serverless function millisecond-এ start হয়, Neon database-ও দ্রুত জাগে, তাই user বুঝতে পারে এমন "ঘুম" নেই।

## Trade-off (ADR-এ লেখা)

- Launch-এ মাসে ৳0 hosting, দ্রুত আর cached storefront।
- বাংলাদেশের checkout, payment আর courier flow পুরোপুরি নিজের হাতে।
- **দাম:** cart, stock reservation আর order state machine হাতে বানাতে হয়, তাই solid unit test লাগে। এজন্য `packages/core`-এ Vitest suite আছে।
- **দাম:** admin UI শুরু থেকে বানানো। Medusa Admin-এর চেয়ে বেশি কাজ, কিন্তু brand মেলে আর দরকার মতো।

## Interview-এ কীভাবে বলব

"মজার জন্য custom নিইনি। Hosting budget ছিল শূন্য, আর free tier-এ always-on server মানে প্রথম load-এ 30 second। Serverless Next.js আর serverless Postgres ওটা দূর করেছে। দাম হিসেবে commerce core নিজে লিখতে হয়েছে, তাই ওটা ছোট রেখেছি, যতটা পারা pure, আর test করা।"
