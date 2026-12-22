import { File as FsFile } from "expo-file-system";
import type { Api } from "@/server/api";
import { VERSION_HEADER, type ActionResult, type Jsonify } from "@campus/core/result";
import { API_URL, rememberSession, sessionCookie } from "./auth";

export type Proc = keyof Api;
export type Input<N extends Proc> = Parameters<Api[N]>[0];
export type Output<N extends Proc> = Jsonify<Awaited<ReturnType<Api[N]>> extends ActionResult<infer R> ? R : never>;
export type Upload = { uri: string; name: string; type: string };

export class RpcError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

const isUpload = (v: unknown): v is Upload => typeof v === "object" && v !== null && "uri" in v && "type" in v;
const hasUpload = (input: unknown) => typeof input === "object" && input !== null && Object.values(input).some((v) => isUpload(v) || (Array.isArray(v) && v.some(isUpload)));

export const asFile = (upload: Upload) => upload as unknown as File;

function toForm(input: Record<string, unknown>) {
  const form = new FormData();
  const put = (key: string, value: unknown) => {
    if (value === undefined) return;
    if (isUpload(value)) form.append(key, new FsFile(value.uri) as unknown as Blob, value.name);
    else if (typeof value === "string") form.append(key, value);
    else form.append(key, `json:${JSON.stringify(value)}`);
  };
  for (const [key, value] of Object.entries(input)) {
    if (Array.isArray(value) && value.some(isUpload)) value.forEach((v) => put(`${key}[]`, v));
    else put(key, value);
  }
  return form;
}

type Reply<T> = { ok: true; data: T; same?: true } | { ok: false; error?: string; fieldErrors?: Record<string, string> };

const versions = new WeakMap<object, string>();

export const versionOf = (data: unknown) => (typeof data === "object" && data !== null ? versions.get(data) : undefined);

export function tagVersion<T>(data: T, version: string | null | undefined) {
  if (version && typeof data === "object" && data !== null) versions.set(data, version);
  return data;
}

const offline = (e: unknown) => {
  const message = e instanceof Error ? e.message : "";
  return new RpcError(!message || /network|failed to connect|timed out/i.test(message) ? "You're offline. Check your connection and try again." : message, 0);
};

export async function rpc<N extends Proc>(name: N, input?: Input<N>, known?: Output<N>): Promise<Output<N>> {
  const multipart = hasUpload(input);
  const cookie = await sessionCookie();
  const version = versionOf(known);
  const response = await fetch(`${API_URL}/api/rpc/${name}`, {
    method: "POST",
    credentials: "omit",
    headers: { Cookie: cookie, ...(multipart ? {} : { "Content-Type": "application/json" }), ...(version ? { [VERSION_HEADER]: version } : {}) },
    body: input === undefined ? undefined : multipart ? toForm(input as Record<string, unknown>) : JSON.stringify(input),
  }).catch((e: unknown) => {
    throw offline(e);
  });
  const body = (await response.json().catch(() => null)) as Reply<Output<N>> | null;
  if (!body?.ok) throw new RpcError(body?.error ?? "Something went wrong. Try again.", response.status, body?.fieldErrors);
  void rememberSession(response.headers.get("set-cookie"), cookie);
  return body.same && known !== undefined ? known : tagVersion(body.data, response.headers.get(VERSION_HEADER));
}
