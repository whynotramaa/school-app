import { useMutation, useQueryClient } from "@tanstack/react-query";
import { rpc } from "~/lib/rpc";
import { haptic } from "~/ui/haptics";
import { toast } from "~/ui/toast";

export type PollData = { options: { label: string; votes: number }[]; total: number; choice: number | null; choices: number[]; multi: boolean };

export function cast(poll: PollData, choice: number): PollData {
  const next = poll.multi ? (poll.choices.includes(choice) ? poll.choices.filter((c) => c !== choice) : [...poll.choices, choice]) : [choice];
  return {
    ...poll,
    options: poll.options.map((o, i) => ({ ...o, votes: o.votes + (next.includes(i) ? 1 : 0) - (poll.choices.includes(i) ? 1 : 0) })),
    total: poll.total + (next.length ? 1 : 0) - (poll.choices.length ? 1 : 0),
    choices: next,
    choice: next[0] ?? null,
  };
}

type Holder = { id?: string; poll: (PollData & { postId?: string }) | null };
type Shape = { messages?: Holder[]; posts?: Holder[] };

export function useVote() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { postId: string; choice: number }) => rpc("classroom.vote", v),
    onMutate: async ({ postId, choice }) => {
      await client.cancelQueries({ queryKey: ["classroom.chat"] });
      await client.cancelQueries({ queryKey: ["classroom.detail"] });
      const before = [...client.getQueriesData({ queryKey: ["classroom.chat"] }), ...client.getQueriesData({ queryKey: ["classroom.detail"] })];
      const patch = (h: Holder) => (h.poll && (h.poll.postId ?? h.id) === postId ? { ...h, poll: { ...h.poll, ...cast(h.poll, choice) } } : h);
      for (const [key, data] of before) {
        const d = data as Shape | undefined;
        if (d) client.setQueryData(key, { ...d, ...(d.messages && { messages: d.messages.map(patch) }), ...(d.posts && { posts: d.posts.map(patch) }) });
      }
      haptic.select();
      return { before };
    },
    onError: (error, _v, ctx) => {
      ctx?.before.forEach(([key, data]) => client.setQueryData(key, data));
      haptic.error();
      toast.error(error.message);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ["classroom.chat"] });
      void client.invalidateQueries({ queryKey: ["classroom.detail"] });
    },
  });
}
