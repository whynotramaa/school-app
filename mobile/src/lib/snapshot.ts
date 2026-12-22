import Constants from "expo-constants";
import { File, Paths } from "expo-file-system";
import type { QueryKey } from "@tanstack/react-query";
import { queryClient } from "./query";

const SCREENS = new Set<unknown>(["account.state", "home.load", "my.home", "notices.list", "classroom.list"]);
const MAX_AGE = 3 * 86_400_000;
const build = `${Constants.expoConfig?.version}-2`;
const file = new File(Paths.cache, "first-screen.json");

type Snapshot = { build: string; queries: { key: QueryKey; data: unknown; at: number }[] };
let timer: ReturnType<typeof setTimeout> | undefined;

function discard() {
  clearTimeout(timer);
  timer = undefined;
  try {
    if (file.exists) file.delete();
  } catch {}
}

function save() {
  timer = undefined;
  const queries = queryClient
    .getQueryCache()
    .getAll()
    .filter((q) => SCREENS.has(q.queryKey[0]) && q.state.status === "success")
    .map((q) => ({ key: q.queryKey, data: q.state.data, at: q.state.dataUpdatedAt }));
  try {
    file.write(JSON.stringify({ build, queries } satisfies Snapshot));
  } catch {
    discard();
  }
}

export function restoreSnapshot() {
  try {
    if (file.exists) {
      const saved = JSON.parse(file.textSync()) as Snapshot;
      if (saved.build === build) for (const q of saved.queries) if (Date.now() - q.at < MAX_AGE) queryClient.setQueryData(q.key, q.data, { updatedAt: q.at });
    }
  } catch {
    discard();
  }
  queryClient.getQueryCache().subscribe((event) => {
    if (event.type === "updated" && event.action.type === "success" && SCREENS.has(event.query.queryKey[0])) timer ??= setTimeout(save, 2000);
  });
}

export function forgetEverything() {
  discard();
  queryClient.clear();
}

export function startOver() {
  discard();
  void queryClient.resetQueries();
}
