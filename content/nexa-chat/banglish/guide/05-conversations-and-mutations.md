---
title: "Conversation list, mutation, invalidate"
summary: "useQuery diye list, useMutation diye notun chat ba group, ar kaj shesh hole list refresh."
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

## Query key ekta constant

`["conversations"]` string bar bar hate likhle kothao typo hole invalidate kaj korbe na, ar keu bujhbe o na. Export kora constant `useRealtimeMessages` o use kore.

## invalidateQueries ki kore

1. Oi key er cache ke "stale" mark kore.
2. Kono component oi query use korle (sidebar khola) shathe shathe background e refetch.
3. Notun data ashle UI update. Refetch er shomoy purono list dekhay, khali hoye jay na.

Notun group er pura object (participant, last message) API kemon dey jana nai, tai nije cache e boshanor bodole server theke abar ana shohoj ar thik.

## mutate bonam mutateAsync

```ts
// NewConversation.tsx
try {
  const conversation = await startConversation(userId);   // mutateAsync: promise return kore
  onOpenChange(false);
  onConversationCreated(conversation.id);                 // notun chat shathe shathe khulo
} catch (error) {
  console.error(error);
}
```

`mutateAsync` er result await kora jay, kintu error hole throw kore, tai `try/catch` lage. `mutate` throw kore na, `onError` callback e error jay. Result dorkar hole `mutateAsync`.

## Group API

```text
POST   /conversations/group                      notun group
POST   /conversations/:id/participants           member jog
DELETE /conversations/:id/participants/:userId   member bad
POST   /conversations/:id/admins                 admin banano
PATCH  /conversations/:id                        nam bodlano
```

`lib/api/groups.ts` e protita endpoint er ekta function. Component jane na URL ki, shudhu `createGroup(name, ids)` call kore.

## Selected conversation id, object na

```ts
const [selectedConversation, setSelectedConversation] = useState<string | null>(null);

const activeConversation = useMemo(
  () => conversations.find((c) => c.id === selectedConversation) ?? null,
  [conversations, selectedConversation],
);
```

State e shudhu **id**. Object rakhle list refetch er por state e purono copy theke jeto (purono nam, purono member). Id theke protibar list e khuje nile shob shomoy notun data.
