import { useState } from "react";
import { QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { haptic } from "~/ui/haptics";
import { toast } from "~/ui/toast";
import { RpcError, rpc, type Input, type Output, type Proc } from "./rpc";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 15_000, retry: (count, error) => !(error instanceof RpcError && error.status >= 400 && error.status < 500) && count < 2 },
  },
});

export function useLoad<N extends Proc>(name: N, input?: Input<N>, options: { enabled?: boolean; refetchInterval?: number } = {}) {
  return useQuery({ queryKey: [name, input ?? {}], queryFn: () => rpc(name, input), ...options });
}

type ActOptions<N extends Proc> = { success?: string | ((data: Output<N>) => string); onSuccess?: (data: Output<N>) => void; quiet?: boolean };

export function useAct<N extends Proc>(name: N, options: ActOptions<N> = {}) {
  const client = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useMutation({
    mutationFn: (input: Input<N>) => rpc(name, input),
    onMutate: () => setErrors({}),
    onSuccess: async (data) => {
      if (!options.quiet) haptic.success();
      const message = typeof options.success === "function" ? options.success(data) : options.success;
      if (message) toast.success(message);
      options.onSuccess?.(data);
      await client.invalidateQueries();
    },
    onError: (error) => {
      haptic.error();
      if (error instanceof RpcError) setErrors(error.fieldErrors);
      if (!options.quiet) toast.error(error.message);
    },
  });
  return { run: mutation.mutate, runAsync: mutation.mutateAsync, pending: mutation.isPending, errors, setErrors };
}
