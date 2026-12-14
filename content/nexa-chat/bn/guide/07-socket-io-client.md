---
title: "Socket.IO client: connect, event, cleanup"
summary: "Token দিয়ে handshake, শুধু websocket transport, event listen, আর component unmount এ disconnect।"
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

    socket.on("message:new", (payload: unknown) => { /* cache update, পরের section */ });
    socket.on("conversation:updated", () => {
      queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
    });
    socket.on("connect_error", (error) => console.error("Socket connection error:", error.message));

    return () => { socket.disconnect(); };
  }, [queryClient]);
}
```

`ChatLayout` এ একবার call হয়, তাই পুরো chat page এ **একটা** connection।

## Handshake এ token

`auth: { token }` connect এর সময় server এ যায়। Server `socket.handshake.auth.token` verify করে, ভুল হলে connection reject, আর client এ `connect_error`।

Query string এ (`?token=...`) না দিয়ে `auth` এ কেন? URL server log, proxy log এ লেখা থাকে। `auth` payload log এ আসে না।

## `transports: ["websocket"]`

Default এ Socket.IO আগে HTTP long polling দিয়ে শুরু করে, তারপর WebSocket এ upgrade করে। সরাসরি websocket:

- একটা কম round trip, দ্রুত connect।
- Render/Vercel এর মতো load balancer এ polling এর **sticky session** লাগে (প্রতিটা poll একই server এ যেতে হবে)। শুধু websocket এ এটা লাগে না।
- ক্ষতি: কোনো network WebSocket block করলে polling fallback থাকে না।

## Cleanup কেন জরুরি

```ts
return () => { socket.disconnect(); };
```

Cleanup না থাকলে:

- Chat page থেকে চলে গেলেও connection খোলা থাকত।
- React dev mode এ (Strict Mode) effect দুইবার চলে। Cleanup ছাড়া **দুইটা** socket, আর প্রতিটা message **দুইবার** cache এ যেত।
- Logout এর পরও পুরনো token এর socket message পেতে থাকত।

## Server এ কী হয় (concept)

Server এই repo তে নেই, কিন্তু সাধারণত:

```ts
io.use((socket, next) => {                       // handshake middleware
  const user = verifyJwt(socket.handshake.auth.token);
  if (!user) return next(new Error("unauthorized"));
  socket.data.user = user;
  next();
});

io.on("connection", (socket) => {
  socket.join(`user:${socket.data.user.id}`);     // প্রতিটা user এর নিজের room
});

// message save হওয়ার পর, প্রতিটা participant কে:
io.to(`user:${participantId}`).emit("message:new", message);
```

**Room** হলো একটা নাম, যার সব socket কে একসাথে message পাঠানো যায়। User room এ থাকলে একই user এর 3 টা tab এও message যায়। Client room join করে না, server করে। তাই কেউ অন্যের chat এ কান পাততে পারে না।

## Reconnect

Network গেলে Socket.IO নিজেই আবার connect করে (exponential backoff)। কিন্তু disconnect থাকা সময় যে message এসেছে, সেগুলো socket আবার পাঠায় না। Original code এ এটা handle করা ছিল না। PR #1 এ `socket.io.on("reconnect")` এ messages আর conversations invalidate করা হয়, আর offline থাকলে "Reconnecting…" banner দেখায় (section 14)।
