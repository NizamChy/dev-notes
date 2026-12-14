---
title: "Chat এর scroll: নিচে থাকো, পুরনো পড়লে জোর কোরো না"
summary: "প্রথম load এ নিচে, পুরনো message load এ position ঠিক রাখা, নতুন message এ শুধু নিচে থাকলে scroll, আর jump button।"
---

Chat এর scroll এ চারটা নিয়ম:

1. Chat খুললে সবচেয়ে নতুন message (নিচে) দেখাবে।
2. উপরে গেলে পুরনো message load হবে, কিন্তু screen লাফ দেবে না।
3. নতুন message আসলে: নিচে থাকলে scroll করে দেখাও, উপরে পুরনো পড়লে **জোর করে নিচে নিও না**।
4. উপরে থাকলে "নতুন message" button দেখাও।

## Ref দিয়ে মনে রাখা

```ts
const containerRef = useRef<HTMLDivElement>(null);
const bottomRef = useRef<HTMLDivElement>(null);       // list এর শেষে খালি div
const previousHeight = useRef<number | null>(null);   // পুরনো page load এর আগের height
const initialLoad = useRef(true);
const previousMessageCount = useRef(messages.length);
```

এগুলো `useState` না, `useRef`। বদলালে re-render লাগে না, শুধু পরের effect এ পড়তে হবে।

## 1 আর 2: useLayoutEffect

```ts
useLayoutEffect(() => {
  const container = containerRef.current;
  if (!container || !messages.length) return;

  if (initialLoad.current) {                       // প্রথম load: একদম নিচে
    container.scrollTop = container.scrollHeight;
    initialLoad.current = false;
    previousMessageCount.current = messages.length;
    return;
  }

  if (previousHeight.current !== null) {           // উপরে পুরনো message যোগ হলো
    container.scrollTop += container.scrollHeight - previousHeight.current;
    previousHeight.current = null;
  }
}, [messages.length]);
```

**Height এর হিসাব:** উপরে 30 টা message যোগ হলে content 1200px বড় হয়। `scrollTop` ও 1200 বাড়ালে user যেই message পড়ছিল সেটাই screen এ থাকে।

**`useLayoutEffect` কেন, `useEffect` না?** `useLayoutEffect` DOM update এর পর কিন্তু **paint এর আগে** চলে। `useEffect` paint এর পর চলে, তাই এক frame এর জন্য user ভুল position দেখত (লাফ)। Scroll position ঠিক করার কাজ layout effect এ।

## উপরে পৌঁছালে আরও load

```ts
function handleScroll() {
  const container = containerRef.current;
  const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
  setShowJumpButton(distanceFromBottom > 180);

  if (container.scrollTop < 100 && hasNextPage && !isFetchingNextPage) {
    previousHeight.current = container.scrollHeight;   // load এর আগে height মনে রাখো
    fetchNextPage();
  }
}
```

`!isFetchingNextPage` check না থাকলে scroll event প্রতি pixel এ চলে, একসাথে 10 টা request যেত।

## 3 আর 4: নতুন message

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

`distanceFromBottom` = scroll করা যায় এমন বাকি অংশ। 150px এর কম মানে user "প্রায় নিচে", তাই smooth scroll। বেশি হলে button।

> **PR #1 এ বদলেছে:** `MessageList` এখন `key={conversation.id}` দিয়ে render হয়, তাই chat বদলালে component নতুন করে mount হয় আর ref নিজেই reset। নিচের reset effect আর লাগে না (section 14)।

## Chat বদলালে reset

```ts
useEffect(() => {
  initialLoad.current = true;
  previousMessageCount.current = 0;
  setShowJumpButton(false);
}, [conversationId]);
```

Ref গুলো component এর সাথে থাকে। নতুন chat এ আগের chat এর হিসাব থেকে গেলে প্রথম load "পুরনো page load" মনে হতো।

> খেয়াল করো: পুরনো page load হলেও `messages.length` বাড়ে, তাই "নতুন message" effect ও চলে। তখন user উপরে, তাই button দেখায়। এটা কোনো ক্ষতি করে না, কারণ উপরে থাকলে `handleScroll` ও button দেখায়। কিন্তু "length বাড়ল মানে নতুন message" অনুমানটা সব সময় ঠিক না। শেষ message এর id তুলনা করা আরও নিশ্চিত।
