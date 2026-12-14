---
title: "Interview talking points"
summary: "Panch ta concept explain korar jonno point, script na."
---

> Mukhosto kore bolo na. Point gulo bujhe nijer bhashay bolo, ar pare hole code khule dekhao.

## Q1. Project ta ek minute e

- Hiring task: deya REST + Socket.IO API er upor chat client; 1-to-1, group, user search
- Next.js 16, TypeScript, TanStack Query, Axios, socket.io-client, Vercel
- REST data anar jonno, socket shudhu live update; socket bondho holeo app chole
- Swagger e response shape chilo na → `normalize.ts` e ekta jaygay shob onuman

## Q2. Real-time kivabe kaj kore

- `io(url, { auth: { token }, transports: ["websocket"] })`, ChatLayout e ekbar
- `message:new` → cache e boshao; `conversation:updated` → list invalidate
- Cleanup e `disconnect()`; na hole Strict Mode e duita socket, duibar message
- Server side concept: handshake middleware e JWT, protita user er room, `io.to(room).emit`

## Q3. Message history ar pagination

- `useInfiniteQuery`, cursor = `before`, 30 ta kore
- Cursor keno: notun message ashle offset shift hoy, cursor hoy na
- `pages.flatMap` → id diye dedupe → `createdAt` diye sort (page order e bhorsha na)
- Upore scroll → `fetchNextPage`, `isFetchingNextPage` diye double request atkano

## Q4. Socket event ar cache

- Pathano message: `setQueryData` (shathe shathe) + `invalidateQueries` (server authoritative)
- Duplicate: mutation response ar socket duita thekei ashe → id check, eki object return
- Immutable update: pages, page, messages copy
- Bug je dhorechi ar fix korechi: `setQueriesData(["messages"])` shob chat e boshay → `messagesKey(message.conversationId)`
- Real API dekhe aro paoa: `conversation`/`sender` field miss, cursor nai → oldest id cursor, optimistic send e `cancelQueries` prothom fetch mere dito (section 14)

## Q5. Chat er scroll

- Prothom load niche; purono load e `scrollTop += newHeight - oldHeight`
- `useLayoutEffect`: paint er age, tai laph nai
- Notun message: niche 150px er moddhe hole scroll, noyto jump button
- Ref e hishab, chat bodlale reset
