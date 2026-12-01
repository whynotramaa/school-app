import { useState } from "react";
import { useLocalSearchParams } from "expo-router";

export function useParams<K extends string>(...keys: K[]) {
  const initial = useLocalSearchParams<Record<K, string>>();
  const [params, setParams] = useState(() => Object.fromEntries(keys.filter((k) => initial[k]).map((k) => [k, initial[k]])) as Partial<Record<K, string>>);
  return [params, (next: Partial<Record<K, string>>) => setParams((p) => ({ ...p, ...next }))] as const;
}
