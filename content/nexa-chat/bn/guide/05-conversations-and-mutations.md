---
title: "Conversation list, mutation, invalidate"
summary: "useQuery দিয়ে list, useMutation দিয়ে নতুন chat বা group, আর কাজ শেষ হলে list refresh।"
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

## Query key একটা constant

`["conversations"]` string বার বার হাতে লিখলে কোথাও typo হলে invalidate কাজ করবে না, আর কেউ বুঝবেও না। Export করা constant `useRealtimeMessages` ও use করে।

## invalidateQueries কী করে

1. ওই key এর cache কে "stale" mark করে।
2. কোনো component ওই query use করলে (sidebar খোলা) সাথে সাথে background এ refetch।
3. নতুন data আসলে UI update। Refetch এর সময় পুরনো list দেখায়, খালি হয়ে যায় না।

নতুন group এর পুরা object (participant, last message) API কেমন দেয় জানা নেই, তাই নিজে cache এ বসানোর বদলে server থেকে আবার আনা সহজ আর ঠিক।

## mutate বনাম mutateAsync

```ts
// NewConversation.tsx
try {
  const conversation = await startConversation(userId);   // mutateAsync: promise return করে
  onOpenChange(false);
  onConversationCreated(conversation.id);                 // নতুন chat সাথে সাথে খোলো
} catch (error) {
  console.error(error);
}
```

`mutateAsync` এর result await করা যায়, কিন্তু error হলে throw করে, তাই `try/catch` লাগে। `mutate` throw করে না, `onError` callback এ error যায়। Result দরকার হলে `mutateAsync`।

## Group API

```text
POST   /conversations/group                      নতুন group
POST   /conversations/:id/participants           member যোগ
DELETE /conversations/:id/participants/:userId   member বাদ
POST   /conversations/:id/admins                 admin বানানো
PATCH  /conversations/:id                        নাম বদলানো
```

`lib/api/groups.ts` এ প্রতিটা endpoint এর একটা function। Component জানে না URL কী, শুধু `createGroup(name, ids)` call করে।

## Selected conversation id, object না

```ts
const [selectedConversation, setSelectedConversation] = useState<string | null>(null);

const activeConversation = useMemo(
  () => conversations.find((c) => c.id === selectedConversation) ?? null,
  [conversations, selectedConversation],
);
```

State এ শুধু **id**। Object রাখলে list refetch এর পর state এ পুরনো copy থেকে যেত (পুরনো নাম, পুরনো member)। Id থেকে প্রতিবার list এ খুঁজে নিলে সব সময় নতুন data।
