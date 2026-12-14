---
title: "Chat scroll: stay at the bottom, don't force it while reading old ones"
summary: "Bottom on first load, keep the position when old messages load, scroll on a new message only if already at the bottom, and a jump button."
---

Chat scrolling has four rules:

1. Opening a chat shows the newest messages (at the bottom).
2. Going up loads older messages, but the screen doesn't jump.
3. When a new message arrives: if at the bottom, scroll to show it; if reading old messages up top, **don't force them down**.
4. If up top, show a "new message" button.

## Remembering with refs

```ts
const containerRef = useRef<HTMLDivElement>(null);
const bottomRef = useRef<HTMLDivElement>(null);       // empty div at the end of the list
const previousHeight = useRef<number | null>(null);   // height before an old page loads
const initialLoad = useRef(true);
const previousMessageCount = useRef(messages.length);
```

These are `useRef`, not `useState`. Changing them doesn't need a re-render, they only need to be read in the next effect.

## 1 and 2: useLayoutEffect

```ts
useLayoutEffect(() => {
  const container = containerRef.current;
  if (!container || !messages.length) return;

  if (initialLoad.current) {                       // first load: all the way down
    container.scrollTop = container.scrollHeight;
    initialLoad.current = false;
    previousMessageCount.current = messages.length;
    return;
  }

  if (previousHeight.current !== null) {           // old messages were added on top
    container.scrollTop += container.scrollHeight - previousHeight.current;
    previousHeight.current = null;
  }
}, [messages.length]);
```

**The height math:** if 30 messages are added on top, the content grows by 1200px. Increasing `scrollTop` by 1200 too keeps the message the user was reading on screen.

**Why `useLayoutEffect`, not `useEffect`?** `useLayoutEffect` runs after the DOM update but **before paint**. `useEffect` runs after paint, so for one frame the user would see the wrong position (a jump). Fixing the scroll position belongs in a layout effect.

## Load more when reaching the top

```ts
function handleScroll() {
  const container = containerRef.current;
  const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
  setShowJumpButton(distanceFromBottom > 180);

  if (container.scrollTop < 100 && hasNextPage && !isFetchingNextPage) {
    previousHeight.current = container.scrollHeight;   // remember the height BEFORE loading
    fetchNextPage();
  }
}
```

Without the `!isFetchingNextPage` check, the scroll event fires on every pixel, and 10 requests would go out at once.

## 3 and 4: new message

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

`distanceFromBottom` = the remaining part you can still scroll. Under 150px means the user is "almost at the bottom", so smooth scroll. More than that, show the button.

> **Changed in PR #1:** `MessageList` now renders with `key={conversation.id}`, so switching chats mounts the component fresh and the refs reset by themselves. The reset effect below isn't needed anymore (section 14).

## Reset on chat switch

```ts
useEffect(() => {
  initialLoad.current = true;
  previousMessageCount.current = 0;
  setShowJumpButton(false);
}, [conversationId]);
```

The refs live with the component. If the previous chat's numbers carried over to a new chat, the first load would look like an "old page load".

> Note: when an old page loads, `messages.length` also grows, so the "new message" effect runs too. At that moment the user is up top, so the button shows. This does no harm, because `handleScroll` also shows the button when up top. But the assumption "length grew means a new message" isn't always right. Comparing the last message's id is more reliable.
