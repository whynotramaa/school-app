export const VERSION_HEADER = "x-data-version";

export type ActionResult<T = null> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type Jsonify<T> = T extends Date
  ? string
  : T extends (infer U)[]
    ? Jsonify<U>[]
    : T extends Set<unknown> | Map<unknown, unknown>
      ? Record<string, never>
      : T extends object
        ? { [K in keyof T]: Jsonify<T[K]> }
        : T;
