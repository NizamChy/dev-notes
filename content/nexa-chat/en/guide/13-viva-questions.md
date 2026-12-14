---
title: "What a viva might ask"
summary: "16 likely questions and the key points of the answers. You can practice them in the flashcards."
---

| Question | Key points of the answer |
| --- | --- |
| Why REST when there's a socket? | REST fetches data (history, list, pages); the socket is only for live updates. The app works even if the socket is down |
| Polling vs WebSocket? | Polling asks again and again, mostly wasted; WebSocket is one open connection, the server pushes |
| What if the socket URL has `/api`? | Socket.IO treats the path as a namespace, it doesn't connect |
| Why the token in `auth`, not the query string? | URLs stay in logs; the `auth` payload doesn't go to logs |
| Why `transports: ["websocket"]`? | Skips polling, faster; no sticky session needed on a load balancer |
| What if useEffect cleanup doesn't disconnect? | Leak; two sockets in Strict Mode, messages twice |
| Why cursor pagination? | New messages shift the offset, duplicates/misses; cursor counts from a specific message |
| Why sort instead of reversing pages? | Order inside a page isn't certain; sorting by createdAt is always right |
| Where do duplicate messages come from? | Mutation response + socket echo + refetch; dedupe by id |
| setQueryData vs setQueriesData? | One exact key vs every key that matches a filter |
| What was the bug in the socket handler? | The `["messages"]` filter puts it into every chat; fix `messagesKey(conversationId)` (merged) |
| Why useLayoutEffect for scroll? | Runs before paint, so the position doesn't jump |
| Risk of a token in localStorage? | Stolen via XSS; httpOnly cookie is safer, but hard with a cross-domain API |
| Why the `ready` flag in useAuth? | No localStorage on the server; first renders don't match → hydration mismatch. Now done with `useSyncExternalStore`, no effect |
| Pagination when the API gives no cursor? | Use the id of the oldest message in the page as the `before` cursor |
| Risk of `cancelQueries` in optimistic send? | It can cancel the first history fetch and leave the chat empty; with a socket it isn't even needed |
