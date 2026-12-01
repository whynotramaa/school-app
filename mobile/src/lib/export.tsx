import { shareXlsx } from "./files";
import { useAct } from "./query";
import type { Input, Proc } from "./rpc";
import { SeeAll } from "~/ui/card";
import { IconButton } from "~/ui/button";

export function useExport<N extends Proc>(name: N, filename: string) {
  const act = useAct(name, { quiet: false, onSuccess: (data) => void shareXlsx(data as string, filename) });
  return { run: (input: Input<N>) => act.run(input), pending: act.pending };
}

export function ExportButton<N extends Proc>({ action, input, filename, asLink }: { action: N; input: Input<N>; filename: string; asLink?: boolean }) {
  const x = useExport(action, filename);
  if (asLink) return <SeeAll label="Export" icon="download" onPress={() => !x.pending && x.run(input)} />;
  return <IconButton icon="download" label="Export to Excel" onPress={() => !x.pending && x.run(input)} />;
}
