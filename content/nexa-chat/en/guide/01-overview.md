---
title: "What the project is, and why both REST and socket"
summary: "Frontend only, the backend was provided. Which work goes over REST, which over socket, and the folder layout."
---

Nexa Chat is Part 1 of a hiring task. The company provided the backend (REST API + Socket.IO server), so this repo has only the **client**: Next.js 16, TypeScript, Tailwind, TanStack Query, Axios, `socket.io-client`.

```text
NEXT_PUBLIC_API_URL=https://frontend-task-chatapp.onrender.com/api   ← REST
NEXT_PUBLIC_SOCKET_URL=https://frontend-task-chatapp.onrender.com    ← Socket.IO (without /api!)
```

If you put `/api` in the socket URL, Socket.IO treats `/api` as a **namespace**, and it doesn't connect. Socket.IO's path is separate (`/socket.io/`), and the namespace comes from the URL's path.

## Who does what

| Task | Which way | Why |
| --- | --- | --- |
| Login, current user | REST | One-off work, needs a response |
| Conversation list, user search | REST | Can be cached and refetched |
| Old messages (history) | REST, paged | Lots of data, fetched in chunks with a cursor |
| Sending a message | REST `POST /messages` | The response gives the saved message (with id) |
| New messages sent by others | Socket `message:new` | The server pushes them itself, no polling needed |
| Something changed in a conversation | Socket `conversation:updated` | Signal to refresh the list |

The socket does not replace REST. REST is for **fetching** data, the socket is only for **announcing** that "something changed". The app works even if the socket is down, only live updates stop.

## Polling vs WebSocket

```text
Polling:   client → "anything new?" → server "no"   (every 3 sec, most requests wasted)
WebSocket: one connection stays open, the server pushes at any time
```

Socket.IO is a layer on top of WebSocket: auto reconnect, event names (`socket.on("message:new")`), rooms, and a fallback to long polling if WebSocket doesn't work.

## Folders

```text
app/                 pages (landing, login, chat)
components/chat/     UI: ConversationList, MessageList, MessageInput ...
hooks/               useAuth, useConversations, useMessages, useRealtimeMessages, useUsers
lib/api/             REST functions for each resource (auth, messages, groups ...)
lib/api-client.ts    Axios instance + token interceptor
lib/normalize.ts     converts the API's unknown shape into our own types
lib/storage.ts       token and user in localStorage
types/               Message, Conversation, User
```

Components never call Axios directly. Component → hook → `lib/api` → `apiClient`. If the API changes, you only touch `lib/api` and `normalize`.
