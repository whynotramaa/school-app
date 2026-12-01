import { TRANSPORT } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { getBoard } from "@/server/transport";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await requireSchool();
  if (!TRANSPORT.includes(ctx.role)) return new Response("Forbidden", { status: 403 });
  return Response.json(await getBoard(ctx.schoolId), { headers: { "Cache-Control": "no-store" } });
}
