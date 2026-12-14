---
title: "Project টা কী, আর REST + socket কেন দুইটাই"
summary: "শুধু frontend, backend টা দেওয়া ছিল। কোন কাজ REST এ, কোন কাজ socket এ, আর folder এর গঠন।"
---

Nexa Chat একটা hiring task এর Part 1। Backend (REST API + Socket.IO server) company দিয়েছিল, তাই এই repo তে শুধু **client**: Next.js 16, TypeScript, Tailwind, TanStack Query, Axios, `socket.io-client`।

```text
NEXT_PUBLIC_API_URL=https://frontend-task-chatapp.onrender.com/api   ← REST
NEXT_PUBLIC_SOCKET_URL=https://frontend-task-chatapp.onrender.com    ← Socket.IO (/api ছাড়া!)
```

Socket URL এ `/api` দিলে Socket.IO `/api` কে **namespace** ভাবে, আর connect হয় না। Socket.IO এর path আলাদা (`/socket.io/`), namespace URL এর path থেকে আসে।

## কাজ ভাগ

| কাজ | কোন পথে | কেন |
| --- | --- | --- |
| Login, current user | REST | একবারেই কাজ, response লাগে |
| Conversation list, user search | REST | Cache করা যায়, refetch করা যায় |
| পুরনো message (history) | REST, page করে | অনেক data, cursor দিয়ে টুকরো টুকরো |
| Message পাঠানো | REST `POST /messages` | Response এ saved message (id সহ) পাওয়া যায় |
| অন্যের পাঠানো নতুন message | Socket `message:new` | Server নিজেই push করে, polling লাগে না |
| Conversation এ কিছু বদলানো | Socket `conversation:updated` | List refresh করার signal |

Socket দিয়ে REST বদলানো হয়নি। REST data **আনার** জন্য, socket শুধু "কিছু বদলেছে" **জানানোর** জন্য। Socket বন্ধ থাকলেও app চলে, শুধু live update থাকে না।

## Polling বনাম WebSocket

```text
Polling:   client → "নতুন কিছু?" → server "না"   (প্রতি 3 sec, বেশিরভাগ request বেকার)
WebSocket: একটা connection খোলা থাকে, server যে কোনো সময় push করে
```

Socket.IO WebSocket এর উপর একটা layer: auto reconnect, event name (`socket.on("message:new")`), room, আর WebSocket না চললে long polling এ fallback।

## Folder

```text
app/                 page (landing, login, chat)
components/chat/     UI: ConversationList, MessageList, MessageInput ...
hooks/               useAuth, useConversations, useMessages, useRealtimeMessages, useUsers
lib/api/             প্রতিটা resource এর REST function (auth, messages, groups ...)
lib/api-client.ts    Axios instance + token interceptor
lib/normalize.ts     API এর অজানা shape কে নিজের type এ বদলানো
lib/storage.ts       localStorage এ token আর user
types/               Message, Conversation, User
```

Component কখনো সরাসরি Axios call করে না। Component → hook → `lib/api` → `apiClient`। API বদলালে শুধু `lib/api` আর `normalize` এ হাত দিতে হয়।
