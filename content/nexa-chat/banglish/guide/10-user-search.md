---
title: "User search ar message input"
summary: "2 character er age request na, protita search term er alada cache, debounce, ar double send atkano."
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

- `enabled: length >= 2`: "a" likhlei hajar user er request jay na.
- Key te `search`, tai "nizam" ar "niz" alada cache. Backspace diye ager term e firle network e jay na.
- `staleTime: 30s`: user list ghon ghon bodlay na.

## Debounce nai

"nizam" type korle `ni`, `niz`, `niza`, `nizam` = 4 ta request. Shudhu shesh ta kaje lage. Debounce: type thamar 300ms por search term set:

```ts
function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);          // notun key press e ager timer batil
  }, [value, delay]);
  return debounced;
}

const debouncedSearch = useDebounced(search);
const { data } = useUsers(debouncedSearch);
```

Input `search` diye shathe shathe update hoy (typing smooth), query `debouncedSearch` diye.

> Out-of-order response: `niz` er response `nizam` er pore ashleo TanStack Query e bhul result dekhay na, karon protita response nijer key te jay ar UI current key er data dekhay. Nijer `fetch` + `useState` e eta ekta classic bug.

> **PR #1 e kora hoyeche:** `useUsers` er bhitore 300ms debounce, ar search result e nijeke dekhay na.

## Conversation filter: client e

Sidebar er search API call kore na. Already load kora conversation `useMemo` diye nam/phone e filter hoy. Data hate ache, tai server e jawar dorkar nai.

## Message input

```ts
async function handleSubmit(event: FormEvent) {
  event.preventDefault();
  const value = text.trim();
  if (!value || isSending) return;          // khali message ar double send atkay

  try {
    await sendMessage({ text: value });
    setText("");                             // success hole tobei input khali
  } catch (error) {
    console.error("Failed to send message:", error);
  }
}
```

- `trim()`: shudhu space er message jay na.
- `isSending`: Enter duibar druto chaple duita message jay na.
- Fail hole text muche jay na, user abar try korte pare. Kintu user ke kono error dekhay na, shudhu console e. Ekta toast dorkar (porer section).
