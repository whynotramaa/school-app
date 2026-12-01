"use server";

import { z } from "zod";
import { formatBsDateTime } from "@campus/core/time";
import { LEADERS } from "@campus/core/roles";
import { action } from "@/server/action";
import { searchAudit } from "@/server/audit-log";
import { toXlsx } from "@/server/excel";

const filters = z.object({ entity: z.string(), actor: z.string(), action: z.string(), from: z.string(), to: z.string(), q: z.string() });

export const exportAudit = action(LEADERS, filters, async (input, ctx) => {
  const { rows } = await searchAudit(ctx, input, 1, 10_000);
  return toXlsx("Audit log", [
    { header: "Time", width: 24, value: (r: (typeof rows)[number]) => { const t = formatBsDateTime(r.at); return `${t.date} ${t.time}`; } },
    { header: "Actor", value: (r) => r.actor ?? "System" },
    { header: "Entity", value: (r) => r.entity },
    { header: "Entity id", width: 38, value: (r) => r.entityId },
    { header: "Action", value: (r) => r.action },
    { header: "Changes", width: 70, value: (r) => r.changes.map((c) => `${c.key}: ${c.from} -> ${c.to}`).join("; ") },
  ], rows);
});
