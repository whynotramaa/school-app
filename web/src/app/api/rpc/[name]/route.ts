import { api } from "@/server/api";

export const dynamic = "force-dynamic";

type Procedure = (input: unknown) => Promise<unknown>;

async function readInput(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (type.startsWith("multipart/form-data")) {
    const form = await request.formData();
    const input: Record<string, unknown> = {};
    for (const key of new Set(form.keys())) {
      const values = form.getAll(key).map((v) => (typeof v === "string" && v.startsWith("json:") ? JSON.parse(v.slice(5)) : v));
      if (key.endsWith("[]")) input[key.slice(0, -2)] = values;
      else input[key] = values[0];
    }
    return input;
  }
  const text = await request.text();
  if (!text) return undefined;
  if (!type.startsWith("application/json")) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function interrupt(error: unknown) {
  const digest = (error as { digest?: string })?.digest ?? "";
  if (digest.startsWith("NEXT_HTTP_ERROR_FALLBACK;")) {
    const status = Number(digest.split(";")[1]);
    return { status, error: status === 404 ? "That record no longer exists." : "You don't have access to this." };
  }
  if (digest.startsWith("NEXT_REDIRECT")) {
    const to = digest.split(";")[2] ?? "";
    if (to.startsWith("/login")) return { status: 401, error: "Sign in again." };
    if (to.startsWith("/onboarding")) return { status: 409, error: "You are not part of a school yet." };
    if (to.startsWith("/app/setup/years")) return { status: 409, error: "Your school has no current academic year yet." };
    return { status: 409, error: "This isn't available right now." };
  }
  return null;
}

export async function POST(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const procedure = Object.hasOwn(api, name) ? (api[name as keyof typeof api] as Procedure) : null;
  if (!procedure) return Response.json({ ok: false, error: "Unknown request." }, { status: 404 });
  const input = await readInput(request);
  if (input === null) return Response.json({ ok: false, error: "Send JSON or form data." }, { status: 415 });
  try {
    return Response.json(await procedure(input), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const known = interrupt(error);
    if (known) return Response.json({ ok: false, error: known.error }, { status: known.status });
    console.error(error);
    return Response.json({ ok: false, error: "Something went wrong. Try again." }, { status: 500 });
  }
}
