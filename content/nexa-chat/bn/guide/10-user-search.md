---
title: "User search আর message input"
summary: "2 character এর আগে request না, প্রতিটা search term এর আলাদা cache, debounce, আর double send আটকানো।"
---

## Search

```ts
export function useUsers(search: string) {
  return useQuery({
    queryKey: ["users", search],
    queryFn: () => searchUsers(search),
    enabled: search.trim().length >= 2,
    staleTime: 30_000,
  });
}
```

- `enabled: length >= 2`: "a" লিখলেই হাজার user এর request যায় না।
- Key তে `search`, তাই "nizam" আর "niz" আলাদা cache। Backspace দিয়ে আগের term এ ফিরলে network এ যায় না।
- `staleTime: 30s`: user list ঘন ঘন বদলায় না।

## Debounce নেই

"nizam" type করলে `ni`, `niz`, `niza`, `nizam` = 4 টা request। শুধু শেষেরটা কাজে লাগে। Debounce: type থামার 300ms পর search term set:

```ts
function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);          // নতুন key press এ আগের timer বাতিল
  }, [value, delay]);
  return debounced;
}

const debouncedSearch = useDebounced(search);
const { data } = useUsers(debouncedSearch);
```

Input `search` দিয়ে সাথে সাথে update হয় (typing smooth), query `debouncedSearch` দিয়ে।

> Out-of-order response: `niz` এর response `nizam` এর পরে আসলেও TanStack Query তে ভুল result দেখায় না, কারণ প্রতিটা response নিজের key তে যায় আর UI current key এর data দেখায়। নিজের `fetch` + `useState` এ এটা একটা classic bug।

> **PR #1 এ করা হয়েছে:** `useUsers` এর ভিতরে 300ms debounce, আর search result এ নিজেকে দেখায় না।

## Conversation filter: client এ

Sidebar এর search API call করে না। Already load করা conversation `useMemo` দিয়ে নাম/phone এ filter হয়। Data হাতে আছে, তাই server এ যাওয়ার দরকার নেই।

## Message input

```ts
async function handleSubmit(event: FormEvent) {
  event.preventDefault();
  const value = text.trim();
  if (!value || isSending) return;          // খালি message আর double send আটকায়

  try {
    await sendMessage({ text: value });
    setText("");                             // success হলে তবেই input খালি
  } catch (error) {
    console.error("Failed to send message:", error);
  }
}
```

- `trim()`: শুধু space এর message যায় না।
- `isSending`: Enter দুইবার দ্রুত চাপলে দুইটা message যায় না।
- Fail হলে text মুছে যায় না, user আবার try করতে পারে। কিন্তু user কে কোনো error দেখায় না, শুধু console এ। একটা toast দরকার (পরের section)।
