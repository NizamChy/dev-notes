---
title: "Viva তে কী জিজ্ঞেস করতে পারে"
summary: "16 টা সম্ভাব্য প্রশ্ন আর উত্তরের মূল কথা। Flashcard এ practice করতে পারো।"
---

| প্রশ্ন | উত্তরের মূল কথা |
| --- | --- |
| Socket থাকতে REST কেন? | REST data আনে (history, list, page); socket শুধু live update। Socket বন্ধ হলেও app চলে |
| Polling বনাম WebSocket? | Polling বার বার জিজ্ঞেস করে, বেশি বেকার; WebSocket একটা খোলা connection, server push করে |
| Socket URL এ `/api` দিলে? | Socket.IO path কে namespace ভাবে, connect হয় না |
| Token query string এ না, `auth` এ কেন? | URL log এ থাকে; `auth` payload log এ যায় না |
| `transports: ["websocket"]` কেন? | Polling skip, দ্রুত; load balancer এ sticky session লাগে না |
| useEffect cleanup এ disconnect না করলে? | Leak; Strict Mode এ দুইটা socket, message দুইবার |
| Cursor pagination কেন? | নতুন message আসলে offset shift হয়, duplicate/miss; cursor নির্দিষ্ট message থেকে |
| Pages উল্টো না করে sort কেন? | Page এর ভিতরের order নিশ্চিত না; createdAt sort সব সময় ঠিক |
| Duplicate message কোথা থেকে? | Mutation response + socket echo + refetch; id দিয়ে dedupe |
| setQueryData বনাম setQueriesData? | একটা exact key বনাম filter মেলে এমন সব key |
| Socket handler এ bug কী ছিল? | `["messages"]` filter সব chat এ বসায়; fix `messagesKey(conversationId)` (merge হয়েছে) |
| useLayoutEffect কেন scroll এ? | Paint এর আগে চলে, তাই position লাফ দেয় না |
| localStorage token এর ঝুঁকি? | XSS এ চুরি; httpOnly cookie নিরাপদ, কিন্তু cross-domain API তে কঠিন |
| `ready` flag useAuth এ কেন? | Server এ localStorage নেই; প্রথম render মেলে না → hydration mismatch। এখন `useSyncExternalStore` দিয়ে, effect ছাড়া |
| API cursor না দিলে pagination? | Page এর সবচেয়ে পুরনো message এর id কে `before` cursor বানাও |
| Optimistic send এ `cancelQueries` এর ঝুঁকি? | প্রথম history fetch cancel হয়ে chat ফাঁকা থাকতে পারে; socket থাকলে দরকারও নেই |
