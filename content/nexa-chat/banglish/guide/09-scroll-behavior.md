---
title: "Chat er scroll: niche thako, purono porle jor koro na"
summary: "Prothom load e niche, purono message load e position thik rakha, notun message e shudhu niche thakle scroll, ar jump button."
---

Chat er scroll e char ta niyom:

1. Chat khulle shobcheye notun message (niche) dekhabe.
2. Upore gele purono message load hobe, kintu screen laph debe na.
3. Notun message ashle: niche thakle scroll kore dekhao, upore purono porle **jor kore niche nio na**.
4. Upore thakle "notun message" button dekhao.

## Ref diye mone rakha

```ts
const containerRef = useRef<HTMLDivElement>(null);
const bottomRef = useRef<HTMLDivElement>(null);       // list er sheshe khali div
const previousHeight = useRef<number | null>(null);   // purono page load er ager height
const initialLoad = useRef(true);
const previousMessageCount = useRef(messages.length);
```

Egulo `useState` na, `useRef`. Bodlale re-render lage na, shudhu porer effect e porte hobe.

## 1 ar 2: useLayoutEffect

```ts
useLayoutEffect(() => {
  const container = containerRef.current;
  if (!container || !messages.length) return;

  if (initialLoad.current) {                       // prothom load: ekdom niche
    container.scrollTop = container.scrollHeight;
    initialLoad.current = false;
    previousMessageCount.current = messages.length;
    return;
  }

  if (previousHeight.current !== null) {           // upore purono message jog holo
    container.scrollTop += container.scrollHeight - previousHeight.current;
    previousHeight.current = null;
  }
}, [messages.length]);
```

**Height er hishab:** upore 30 ta message jog hole content 1200px boro hoy. `scrollTop` o 1200 barale user jei message porchilo shetai screen e thake.

**`useLayoutEffect` keno, `useEffect` na?** `useLayoutEffect` DOM update er por kintu **paint er age** chole. `useEffect` paint er por chole, tai ek frame er jonno user bhul position dekhto (laph). Scroll position thik korar kaj layout effect e.

## Upore pouchhale aro load

```ts
function handleScroll() {
  const container = containerRef.current;
  const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
  setShowJumpButton(distanceFromBottom > 180);

  if (container.scrollTop < 100 && hasNextPage && !isFetchingNextPage) {
    previousHeight.current = container.scrollHeight;   // load er AGE height mone rakho
    fetchNextPage();
  }
}
```

`!isFetchingNextPage` check na thakle scroll event proti pixel e chole, ek sathe 10 ta request jeto.

## 3 ar 4: notun message

```ts
useEffect(() => {
  if (messages.length <= previousMessageCount.current) { previousMessageCount.current = messages.length; return; }

  const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
  if (distanceFromBottom < 150) {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    setShowJumpButton(false);
  } else {
    setShowJumpButton(true);
  }
  previousMessageCount.current = messages.length;
}, [messages.length]);
```

`distanceFromBottom` = scroll kora jay emon baki ongsho. 150px er kom mane user "praay niche", tai smooth scroll. Beshi hole button.

> **PR #1 e bodleche:** `MessageList` ekhon `key={conversation.id}` diye render hoy, tai chat bodlale component notun kore mount hoy ar ref nijei reset. Niche er reset effect ar lage na (section 14).

## Chat bodlale reset

```ts
useEffect(() => {
  initialLoad.current = true;
  previousMessageCount.current = 0;
  setShowJumpButton(false);
}, [conversationId]);
```

Ref gulo component er shathe thake. Notun chat e ager chat er hishab theke gele prothom load "purono page load" mone hoto.

> Khoyal koro: purono page load holeo `messages.length` bare, tai "notun message" effect o chole. Tokhon user upore, tai button dekhay. Eta kono khoti kore na, karon upore thakle `handleScroll` o button dekhay. Kintu "length barlo mane notun message" onuman ta shob shomoy thik na. Shesh message er id tulona kora aro nishchit.
