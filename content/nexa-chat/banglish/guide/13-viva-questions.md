---
title: "Viva te ki jiggesh korte pare"
summary: "16 ta shombhabbo proshno ar uttor er mul kotha. Flashcard e practice korte paro."
---

| Proshno | Uttor er mul kotha |
| --- | --- |
| Socket thakte REST keno? | REST data ane (history, list, page); socket shudhu live update. Socket bondho holeo app chole |
| Polling bonam WebSocket? | Polling bar bar jiggesh kore, beshi bekar; WebSocket ekta khola connection, server push kore |
| Socket URL e `/api` dile? | Socket.IO path ke namespace bhabe, connect hoy na |
| Token query string e na, `auth` e keno? | URL log e thake; `auth` payload log e jay na |
| `transports: ["websocket"]` keno? | Polling skip, druto; load balancer e sticky session lage na |
| useEffect cleanup e disconnect na korle? | Leak; Strict Mode e duita socket, message duibar |
| Cursor pagination keno? | Notun message ashle offset shift hoy, duplicate/miss; cursor nirdishto message theke |
| Pages ulto na kore sort keno? | Page er bhitorer order nishchit na; createdAt sort shob shomoy thik |
| Duplicate message kothay theke? | Mutation response + socket echo + refetch; id diye dedupe |
| setQueryData bonam setQueriesData? | Ekta exact key bonam filter mile emon shob key |
| Socket handler e bug ki chilo? | `["messages"]` filter shob chat e boshay; fix `messagesKey(conversationId)` (merge hoyeche) |
| useLayoutEffect keno scroll e? | Paint er age chole, tai position laph dey na |
| localStorage token er jhuki? | XSS e churi; httpOnly cookie nirapod, kintu cross-domain API te kothin |
| `ready` flag useAuth e keno? | Server e localStorage nai; prothom render mile na → hydration mismatch. Ekhon `useSyncExternalStore` diye, effect chara |
| API cursor na dile pagination? | Page er shob cheye purono message er id ke `before` cursor banao |
| Optimistic send e `cancelQueries` er jhuki? | Prothom history fetch cancel hoye chat faka thakte pare; socket thakle dorkar-o nai |
