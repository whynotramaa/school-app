import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { files } from "@/db/schema";
import { loadSchoolContext } from "@/server/context";
import { readObject } from "@/server/storage";

export async function GET(_request: Request, { params }: RouteContext<"/api/files/[...key]">) {
  const ctx = await loadSchoolContext();
  if (!ctx) return new Response("Unauthorized", { status: 401 });
  if (!ctx.school) return new Response("Forbidden", { status: 403 });
  const key = (await params).key.join("/");
  if (key.split("/")[0] !== ctx.school.id) return new Response("Not found", { status: 404 });
  const [file] = await db
    .select({ mime: files.mime, name: files.name })
    .from(files)
    .where(and(eq(files.key, key), eq(files.schoolId, ctx.school.id)));
  if (!file) return new Response("Not found", { status: 404 });
  const body = await readObject(key);
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": file.mime,
      "Content-Disposition": `inline; filename="${encodeURIComponent(file.name)}"`,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
