---
title: "Conversation list, mutations, invalidate"
summary: "The list with useQuery, a new chat or group with useMutation, and refreshing the list when it's done."
---

```ts
export const CONVERSATIONS_KEY = ["conversations"];

export function useConversations() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: CONVERSATIONS_KEY, queryFn: getConversations });

  const directMutation = useMutation({
    mutationFn: startDirectConversation,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY }),
  });

  const groupMutation = useMutation({
    mutationFn: ({ name, participantIds }: { name: string; participantIds: string[] }) => createGroup(name, participantIds),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY }),
  });

  return {
    ...query,
    conversations: query.data ?? [],
    startConversation: directMutation.mutateAsync,
    createGroup: groupMutation.mutateAsync,
    isCreating: directMutation.isPending || groupMutation.isPending,
  };
}
```

## The query key is a constant

If you type the `["conversations"]` string by hand again and again, a typo somewhere makes invalidate stop working, and nobody notices. `useRealtimeMessages` also uses the exported constant.

## What invalidateQueries does

1. Marks that key's cache as "stale".
2. If any component is using that query (sidebar open), it refetches in the background right away.
3. When new data arrives, the UI updates. During the refetch the old list stays on screen, it doesn't go empty.

We don't know what full object (participants, last message) the API returns for a new group, so fetching from the server again is simpler and more correct than putting it in the cache ourselves.

## mutate vs mutateAsync

```ts
// NewConversation.tsx
try {
  const conversation = await startConversation(userId);   // mutateAsync: returns a promise
  onOpenChange(false);
  onConversationCreated(conversation.id);                 // open the new chat right away
} catch (error) {
  console.error(error);
}
```

You can await the result of `mutateAsync`, but it throws on error, so you need `try/catch`. `mutate` doesn't throw, the error goes to the `onError` callback. If you need the result, use `mutateAsync`.

## Group API

```text
POST   /conversations/group                      new group
POST   /conversations/:id/participants           add member
DELETE /conversations/:id/participants/:userId   remove member
POST   /conversations/:id/admins                 make admin
PATCH  /conversations/:id                        rename
```

`lib/api/groups.ts` has one function per endpoint. The component doesn't know the URL, it just calls `createGroup(name, ids)`.

## Selected conversation id, not the object

```ts
const [selectedConversation, setSelectedConversation] = useState<string | null>(null);

const activeConversation = useMemo(
  () => conversations.find((c) => c.id === selectedConversation) ?? null,
  [conversations, selectedConversation],
);
```

State holds only the **id**. If it held the object, an old copy would stay in state after the list refetched (old name, old members). Looking up the id in the list each time always gives fresh data.
