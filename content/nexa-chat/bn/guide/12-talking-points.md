---
title: "Interview talking points"
summary: "পাঁচটা concept explain করার জন্য point, script না।"
---

> মুখস্থ করে বলো না। Point গুলো বুঝে নিজের ভাষায় বলো, আর পারলে code খুলে দেখাও।

## Q1. Project টা এক minute এ

- Hiring task: দেওয়া REST + Socket.IO API এর উপর chat client; 1-to-1, group, user search
- Next.js 16, TypeScript, TanStack Query, Axios, socket.io-client, Vercel
- REST data আনার জন্য, socket শুধু live update; socket বন্ধ হলেও app চলে
- Swagger এ response shape ছিল না → `normalize.ts` এ একটা জায়গায় সব অনুমান

## Q2. Real-time কীভাবে কাজ করে

- `io(url, { auth: { token }, transports: ["websocket"] })`, ChatLayout এ একবার
- `message:new` → cache এ বসাও; `conversation:updated` → list invalidate
- Cleanup এ `disconnect()`; না হলে Strict Mode এ দুইটা socket, দুইবার message
- Server side concept: handshake middleware এ JWT, প্রতিটা user এর room, `io.to(room).emit`

## Q3. Message history আর pagination

- `useInfiniteQuery`, cursor = `before`, 30 টা করে
- Cursor কেন: নতুন message আসলে offset shift হয়, cursor হয় না
- `pages.flatMap` → id দিয়ে dedupe → `createdAt` দিয়ে sort (page order এ ভরসা না)
- উপরে scroll → `fetchNextPage`, `isFetchingNextPage` দিয়ে double request আটকানো

## Q4. Socket event আর cache

- পাঠানো message: `setQueryData` (সাথে সাথে) + `invalidateQueries` (server authoritative)
- Duplicate: mutation response আর socket দুইটা থেকেই আসে → id check, একই object return
- Immutable update: pages, page, messages copy
- Bug যে ধরেছি আর fix করেছি: `setQueriesData(["messages"])` সব chat এ বসায় → `messagesKey(message.conversationId)`
- Real API দেখে আরও পাওয়া: `conversation`/`sender` field miss, cursor নেই → oldest id cursor, optimistic send এ `cancelQueries` প্রথম fetch মেরে দিত (section 14)

## Q5. Chat এর scroll

- প্রথম load নিচে; পুরনো load এ `scrollTop += newHeight - oldHeight`
- `useLayoutEffect`: paint এর আগে, তাই লাফ নেই
- নতুন message: নিচে 150px এর মধ্যে হলে scroll, নয়তো jump button
- Ref এ হিসাব, chat বদলালে reset
