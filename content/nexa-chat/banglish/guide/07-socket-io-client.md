---
title: "Socket.IO client: connect, event, cleanup"
summary: "Token diye handshake, shudhu websocket transport, event listen, ar component unmount e disconnect."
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

    socket.on("message:new", (payload: unknown) => { /* cache update, porer section */ });
    socket.on("conversation:updated", () => {
      queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
    });
    socket.on("connect_error", (error) => console.error("Socket connection error:", error.message));

    return () => { socket.disconnect(); };
  }, [queryClient]);
}
```

`ChatLayout` e ekbar call hoy, tai puro chat page e **ekta** connection.

## Handshake e token

`auth: { token }` connect er shomoy server e jay. Server `socket.handshake.auth.token` verify kore, bhul hole connection reject, ar client e `connect_error`.

Query string e (`?token=...`) na diye `auth` e keno? URL server log, proxy log e lekha thake. `auth` payload log e ashe na.

## `transports: ["websocket"]`

Default e Socket.IO age HTTP long polling diye shuru kore, tarpor WebSocket e upgrade kore. Shorashori websocket:

- Ekta kom round trip, druto connect.
- Render/Vercel er moto load balancer e polling er **sticky session** lage (protita poll eki server e jete hobe). Shudhu websocket e eta lage na.
- Khoti: kono network WebSocket block korle polling fallback thake na.

## Cleanup keno joruri

```ts
return () => { socket.disconnect(); };
```

Cleanup na thakle:

- Chat page theke chole gele o connection khola thakto.
- React dev mode e (Strict Mode) effect duibar chole. Cleanup chara **duita** socket, ar protita message **duibar** cache e jeto.
- Logout er por o purono token er socket message pete thakto.

## Server e ki hoy (concept)

Server ei repo te nai, kintu shadharonoto:

```ts
io.use((socket, next) => {                       // handshake middleware
  const user = verifyJwt(socket.handshake.auth.token);
  if (!user) return next(new Error("unauthorized"));
  socket.data.user = user;
  next();
});

io.on("connection", (socket) => {
  socket.join(`user:${socket.data.user.id}`);     // protita user er nijer room
});

// message save howar por, protita participant ke:
io.to(`user:${participantId}`).emit("message:new", message);
```

**Room** holo ekta nam, jar shob socket ke ekshathe message pathano jay. User room e thakle eki user er 3 ta tab e o message jay. Client room join kore na, server kore. Tai keu onner chat e kan pette pare na.

## Reconnect

Network gele Socket.IO nijei abar connect kore (exponential backoff). Kintu disconnect thaka shomoy je message eseche, segulo socket abar pathay na. Original code e eta handle kora chilo na. PR #1 e `socket.io.on("reconnect")` e messages ar conversations invalidate kora hoy, ar offline thakle "Reconnecting…" banner dekhay (section 14).
