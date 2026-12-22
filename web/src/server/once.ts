import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { cache } from "react";

const scope = new AsyncLocalStorage<Map<unknown, Map<string, Promise<unknown>>>>();

export const withRequestMemo = <R>(run: () => Promise<R>) => scope.run(new Map(), run);

// React's cache() only memoises while rendering, so route handlers bring their own scope.
export function once<A extends (string | undefined)[], R>(load: (...args: A) => PromiseLike<R>) {
  const run = async (...args: A) => load(...args);
  const rendered = cache(run);
  return (...args: A): Promise<Awaited<R>> => {
    const memo = scope.getStore();
    if (!memo) return rendered(...args) as Promise<Awaited<R>>;
    const key = JSON.stringify(args);
    const calls = memo.get(load) ?? new Map<string, Promise<unknown>>();
    memo.set(load, calls);
    if (!calls.has(key)) calls.set(key, run(...args));
    return calls.get(key) as Promise<Awaited<R>>;
  };
}
