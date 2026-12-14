---
title: "Interview talking points"
summary: "Points for explaining five concepts, not a script."
---

> Don't recite from memory. Understand the points, say them in your own words, and open the code to show if you can.

## Q1. The project in one minute

- Hiring task: a chat client on top of a given REST + Socket.IO API; 1-to-1, groups, user search
- Next.js 16, TypeScript, TanStack Query, Axios, socket.io-client, Vercel
- REST for fetching data, socket only for live updates; the app works even if the socket is down
- Swagger had no response shapes → all guesses in one place in `normalize.ts`

## Q2. How real-time works

- `io(url, { auth: { token }, transports: ["websocket"] })`, once in ChatLayout
- `message:new` → put in cache; `conversation:updated` → invalidate the list
- `disconnect()` in cleanup; otherwise two sockets in Strict Mode, messages twice
- Server side concept: JWT in handshake middleware, a room per user, `io.to(room).emit`

## Q3. Message history and pagination

- `useInfiniteQuery`, cursor = `before`, 30 at a time
- Why cursor: offset shifts when new messages arrive, cursor doesn't
- `pages.flatMap` → dedupe by id → sort by `createdAt` (don't trust page order)
- Scroll up → `fetchNextPage`, `isFetchingNextPage` blocks double requests

## Q4. Socket events and the cache

- Sent message: `setQueryData` (instant) + `invalidateQueries` (server authoritative)
- Duplicates: comes from both the mutation response and the socket → id check, return the same object
- Immutable update: copy pages, page, messages
- The bug I caught and fixed: `setQueriesData(["messages"])` puts it into every chat → `messagesKey(message.conversationId)`
- Found more by looking at the real API: `conversation`/`sender` fields missed, no cursor → oldest id as cursor, `cancelQueries` in optimistic send killed the first fetch (section 14)

## Q5. Chat scroll

- First load at the bottom; on old load `scrollTop += newHeight - oldHeight`
- `useLayoutEffect`: before paint, so no jump
- New message: scroll if within 150px of the bottom, otherwise the jump button
- Numbers kept in refs, reset on chat switch
