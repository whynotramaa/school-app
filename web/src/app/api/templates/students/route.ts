import { getSession } from "@/server/context";
import { templateWorkbook } from "@/server/student-import";

export async function GET() {
  if (!(await getSession())) return new Response("Unauthorized", { status: 401 });
  const buffer = await templateWorkbook();
  return new Response(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="campus-students-template.xlsx"',
    },
  });
}
