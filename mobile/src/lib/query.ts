import { useState } from "react";
import { AppState } from "react-native";
import { useIsFocused } from "expo-router";
import { addNetworkStateListener } from "expo-network";
import { focusManager, onlineManager, QueryClient, queryOptions, replaceEqualDeep, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { haptic } from "~/ui/haptics";
import { toast } from "~/ui/toast";
import { RpcError, rpc, tagVersion, versionOf, type Input, type Output, type Proc } from "./rpc";

focusManager.setEventListener((onFocus) => {
  const subscription = AppState.addEventListener("change", (state) => onFocus(state === "active"));
  return () => subscription.remove();
});

onlineManager.setEventListener((setOnline) => {
  const subscription = addNetworkStateListener((state) => setOnline(state.isConnected !== false));
  return () => subscription.remove();
});

export const queryClient = new QueryClient({
  defaultOptions: {
    mutations: { networkMode: "always" },
    queries: { networkMode: "always", gcTime: 20 * 60_000, staleTime: 15_000, retry: (count, error) => !(error instanceof RpcError && error.status >= 400 && error.status < 500) && count < 2 },
  },
});

export function loadOptions<N extends Proc>(name: N, input?: Input<N>) {
  const queryKey = [name, input ?? {}] as const;
  return queryOptions({
    queryKey,
    queryFn: () => rpc(name, input, queryClient.getQueryData<Output<N>>(queryKey)),
    structuralSharing: (prev, next) => tagVersion(replaceEqualDeep(prev, next), versionOf(next)),
  });
}

export const preload = (name: Proc) => void queryClient.prefetchQuery({ ...loadOptions(name), queryKey: [name, {}] });

export function useLoad<N extends Proc>(name: N, input?: Input<N>, options: { enabled?: boolean; refetchInterval?: number } = {}) {
  return useQuery({ ...loadOptions(name, input), subscribed: useIsFocused(), ...options });
}

export function useAccount(enabled = true) {
  return useQuery({ ...loadOptions("account.state"), enabled });
}

export function usePullRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = () => {
    setRefreshing(true);
    void refetch().finally(() => setRefreshing(false));
  };
  return { refreshing, onRefresh };
}

type ActOptions<N extends Proc> = { success?: string | ((data: Output<N>) => string); onSuccess?: (data: Output<N>) => void; quiet?: boolean };

export function useAct<N extends Proc>(name: N, options: ActOptions<N> = {}) {
  const client = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useMutation({
    mutationFn: (input: Input<N>) => rpc(name, input),
    onMutate: () => setErrors({}),
    onSuccess: (data) => {
      if (!options.quiet) haptic.success();
      const message = typeof options.success === "function" ? options.success(data) : options.success;
      if (message) toast.success(message);
      options.onSuccess?.(data);
      void client.invalidateQueries();
    },
    onError: (error) => {
      haptic.error();
      if (error instanceof RpcError) setErrors(error.fieldErrors);
      if (!options.quiet) toast.error(error.message);
    },
  });
  return { run: mutation.mutate, runAsync: mutation.mutateAsync, pending: mutation.isPending, errors, setErrors };
}
