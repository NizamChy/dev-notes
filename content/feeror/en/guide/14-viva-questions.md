---
title: "What a viva might ask"
summary: "16 likely questions with the key points of each answer. Practice them in the flashcards."
---

| Question | Key points of the answer |
| --- | --- |
| Why not Medusa? | Always-on server + Redis; free tiers sleep → 30-60 s first load. Serverless Next.js + Neon don't sleep. ADR 0001 |
| Why a monorepo? | Two apps share schema, auth and business rules; one change shows up in both; one CI |
| Why do packages ship `.ts` with no build? | `exports` point at source, `transpilePackages` compiles them in the app; no dist to rebuild |
| Why integer poisha? | Floats drift (`0.1 + 0.2`); integers sum exactly; convert at the edges only |
| Why a cookie cart, and why no prices in it? | Guests, no DB write per add, small; the user can edit cookies, so prices are always re-read |
| How does checkout prevent overselling? | Conditional `UPDATE ... WHERE stock >= q` inside a transaction; 0 rows → throw → rollback |
| Why sort lines before reserving? | Same lock order for every checkout → no deadlock |
| Why the Neon `Pool` and not the HTTP driver? | HTTP can't run interactive transactions; checkout needs read-decide-write in one transaction |
| Why is the `db` a Proxy? | Created on first use, so imports don't crash without `DATABASE_URL` (CI); one pool on `globalThis` |
| Why snapshot order items? | Later edits to products must never change past orders and invoices |
| What does `FOR UPDATE` do in changeOrderStatus? | Locks the order row; a second concurrent change waits and then fails `canTransition`, no double restock |
| What happens to stock on cancel? | Each item's quantity added back + `inventory_movements` row with reason and actor |
| How is the admin protected? | Proxy checks the session cookie exists; `requireRole` with a rank check in every page and action |
| Why `input: false` on role? | Otherwise a client could send `role: "admin"` at sign-up |
| How does the admin refresh the storefront cache? | POST to `/api/revalidate` with a bearer secret; `revalidateTag("catalog")`; failures only logged |
| Why `timingSafeEqual`? | `===` returns early on the first mismatch; the timing can leak the secret |
