---
title: "Project ta ki, ar REST + socket keno duitai"
summary: "Shudhu frontend, backend ta deya chilo. Kon kaj REST e, kon kaj socket e, ar folder er gothon."
---

Nexa Chat ekta hiring task er Part 1. Backend (REST API + Socket.IO server) company diyechilo, tai ei repo te shudhu **client**: Next.js 16, TypeScript, Tailwind, TanStack Query, Axios, `socket.io-client`.

```text
NEXT_PUBLIC_API_URL=https://frontend-task-chatapp.onrender.com/api   ← REST
NEXT_PUBLIC_SOCKET_URL=https://frontend-task-chatapp.onrender.com    ← Socket.IO (/api chara!)
```

Socket URL e `/api` dile Socket.IO `/api` ke **namespace** bhabe, ar connect hoy na. Socket.IO er path alada (`/socket.io/`), namespace URL er path theke ashe.

## Kaj bhag

| Kaj | Kon pothe | Keno |
| --- | --- | --- |
| Login, current user | REST | Ekbar e kaj, response lage |
| Conversation list, user search | REST | Cache kora jay, refetch kora jay |
| Purono message (history) | REST, page kore | Onek data, cursor diye tukro tukro |
| Message pathano | REST `POST /messages` | Response e saved message (id shoho) pawa jay |
| Onner pathano notun message | Socket `message:new` | Server nijei push kore, polling lage na |
| Conversation e kichu bodlano | Socket `conversation:updated` | List refresh korar signal |

Socket diye REST bodlano hoyni. REST data **anar** jonno, socket shudhu "kichu bodleche" **janano** er jonno. Socket bondho thakleo app chole, shudhu live update thake na.

## Polling bonam WebSocket

```text
Polling:   client → "notun kichu?" → server "na"   (proti 3 sec, beshirbhag request bekar)
WebSocket: ekta connection khola thake, server je kono shomoy push kore
```

Socket.IO WebSocket er upor ekta layer: auto reconnect, event name (`socket.on("message:new")`), room, ar WebSocket na chole long polling e fallback.

## Folder

```text
app/                 page (landing, login, chat)
components/chat/     UI: ConversationList, MessageList, MessageInput ...
hooks/               useAuth, useConversations, useMessages, useRealtimeMessages, useUsers
lib/api/             protita resource er REST function (auth, messages, groups ...)
lib/api-client.ts    Axios instance + token interceptor
lib/normalize.ts     API er ojana shape ke nijer type e bodlano
lib/storage.ts       localStorage e token ar user
types/               Message, Conversation, User
```

Component kokhono shorashori Axios call kore na. Component → hook → `lib/api` → `apiClient`. API bodlale shudhu `lib/api` ar `normalize` e hat dite hoy.
