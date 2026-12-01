import { File as FsFile } from "expo-file-system";
import type { Api } from "@/server/api";
import type { ActionResult, Jsonify } from "@campus/core/result";
import { API_URL, authClient } from "./auth";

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

export async function rpc<N extends Proc>(name: N, input?: Input<N>): Promise<Output<N>> {
  const multipart = hasUpload(input);
  const response = await fetch(`${API_URL}/api/rpc/${name}`, {
    method: "POST",
    credentials: "omit",
    headers: { Cookie: await authClient.getCookie(), ...(multipart ? {} : { "Content-Type": "application/json" }) },
    body: input === undefined ? undefined : multipart ? toForm(input as Record<string, unknown>) : JSON.stringify(input),
  }).catch((e: unknown) => (e instanceof Error ? e : new Error("")));
  if (response instanceof Error) throw new RpcError(/network|failed to connect|timed out/i.test(response.message) || !response.message ? "You're offline. Check your connection and try again." : response.message, 0);
  const body = (await response.json().catch(() => null)) as { ok: boolean; data?: Output<N>; error?: string; fieldErrors?: Record<string, string> } | null;
  if (!body?.ok) throw new RpcError(body?.error ?? "Something went wrong. Try again.", response.status, body?.fieldErrors);
  return body.data as Output<N>;
}
