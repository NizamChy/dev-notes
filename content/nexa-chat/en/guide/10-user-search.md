---
title: "User search and message input"
summary: "No request before 2 characters, a separate cache for each search term, debounce, and stopping double sends."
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

- `enabled: length >= 2`: typing "a" doesn't send a request for thousands of users.
- `search` is in the key, so "nizam" and "niz" have separate caches. Going back to an earlier term with backspace doesn't hit the network.
- `staleTime: 30s`: the user list doesn't change often.

## No debounce

Typing "nizam" sends `ni`, `niz`, `niza`, `nizam` = 4 requests. Only the last one is useful. Debounce: set the search term 300ms after typing stops:

```ts
function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);          // a new key press cancels the previous timer
  }, [value, delay]);
  return debounced;
}

const debouncedSearch = useDebounced(search);
const { data } = useUsers(debouncedSearch);
```

The input updates right away from `search` (smooth typing), the query uses `debouncedSearch`.

> Out-of-order responses: even if the response for `niz` arrives after `nizam`, TanStack Query doesn't show the wrong result, because each response goes to its own key and the UI shows the current key's data. With your own `fetch` + `useState`, this is a classic bug.

> **Done in PR #1:** a 300ms debounce inside `useUsers`, and you don't show up in your own search results.

## Conversation filter: on the client

The sidebar search doesn't call the API. Already loaded conversations are filtered by name/phone with `useMemo`. The data is already here, so there's no need to go to the server.

## Message input

```ts
async function handleSubmit(event: FormEvent) {
  event.preventDefault();
  const value = text.trim();
  if (!value || isSending) return;          // blocks empty messages and double sends

  try {
    await sendMessage({ text: value });
    setText("");                             // clear the input only on success
  } catch (error) {
    console.error("Failed to send message:", error);
  }
}
```

- `trim()`: a message of only spaces isn't sent.
- `isSending`: pressing Enter twice quickly doesn't send two messages.
- On failure the text isn't erased, so the user can try again. But the user isn't shown any error, it's only in the console. A toast is needed (next section).
