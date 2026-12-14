---
title: "Socket.IO client: connect, events, cleanup"
summary: "Handshake with the token, websocket transport only, listening to events, and disconnecting when the component unmounts."
---

```ts
export function useRealtimeMessages() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL!, {
      auth: { token },
      transports: ["websocket"],
    });

    socket.on("message:new", (payload: unknown) => { /* cache update, next section */ });
    socket.on("conversation:updated", () => {
      queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
    });
    socket.on("connect_error", (error) => console.error("Socket connection error:", error.message));

    return () => { socket.disconnect(); };
  }, [queryClient]);
}
```

It's called once in `ChatLayout`, so the whole chat page has **one** connection.

## Token in the handshake

`auth: { token }` goes to the server at connect time. The server verifies `socket.handshake.auth.token`; if it's wrong, the connection is rejected and the client gets `connect_error`.

Why in `auth` and not in the query string (`?token=...`)? URLs get written to server logs and proxy logs. The `auth` payload doesn't end up in logs.

## `transports: ["websocket"]`

By default Socket.IO starts with HTTP long polling and then upgrades to WebSocket. Going straight to websocket:

- One less round trip, faster connect.
- On load balancers like Render/Vercel, polling needs a **sticky session** (every poll must hit the same server). With websocket only, that's not needed.
- Downside: if a network blocks WebSocket, there's no polling fallback.

## Why cleanup matters

```ts
return () => { socket.disconnect(); };
```

Without cleanup:

- The connection would stay open even after leaving the chat page.
- In React dev mode (Strict Mode) effects run twice. Without cleanup there would be **two** sockets, and every message would go into the cache **twice**.
- Even after logout, the old token's socket would keep receiving messages.

## What happens on the server (concept)

The server isn't in this repo, but it's usually like this:

```ts
io.use((socket, next) => {                       // handshake middleware
  const user = verifyJwt(socket.handshake.auth.token);
  if (!user) return next(new Error("unauthorized"));
  socket.data.user = user;
  next();
});

io.on("connection", (socket) => {
  socket.join(`user:${socket.data.user.id}`);     // each user's own room
});

// after the message is saved, to each participant:
io.to(`user:${participantId}`).emit("message:new", message);
```

A **room** is a name whose sockets can all be sent a message at once. If the user is in a room, the message reaches all 3 tabs of the same user. The client doesn't join rooms, the server does. So nobody can listen in on someone else's chat.

## Reconnect

If the network drops, Socket.IO reconnects by itself (exponential backoff). But messages that arrived while disconnected are not sent again by the socket. The original code didn't handle that. In PR #1, `socket.io.on("reconnect")` invalidates messages and conversations, and a "Reconnecting…" banner shows while offline (section 14).
