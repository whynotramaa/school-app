"use server";

import { z } from "zod";
import { formatBsDateTime } from "@campus/core/time";
import { actionLabel, entityLabel } from "@campus/core/audit";
import { OWNERS } from "@campus/core/roles";
import { action } from "@/server/action";
import { AUDIT_SORTS, searchAudit } from "@/server/audit-log";
import { toXlsx } from "@/server/excel";

const filters = z.object({ category: z.string(), entity: z.string(), actor: z.string(), action: z.string(), from: z.string(), to: z.string(), q: z.string(), sort: z.enum(AUDIT_SORTS), dir: z.enum(["asc", "desc"]) });

export const exportAudit = action(OWNERS, filters, async (input, ctx) => {
  const { rows } = await searchAudit(ctx, input, 1, 20_000);
  return toXlsx("Audit log", [
    { header: "Time", width: 24, value: (r: (typeof rows)[number]) => { const t = formatBsDateTime(r.at); return `${t.date} ${t.time}`; } },
    { header: "Who", value: (r) => r.actor ?? "System" },
    { header: "Role", value: (r) => r.actorRole ?? "" },
    { header: "Did", value: (r) => actionLabel(r.action) },
    { header: "What", value: (r) => entityLabel(r.entity) },
    { header: "Target", width: 32, value: (r) => r.target ?? "" },
    { header: "Record id", width: 38, value: (r) => r.entityId },
    { header: "Details", width: 80, value: (r) => r.changes.map((c) => (c.from ? `${c.key}: ${c.from} -> ${c.to}` : `${c.key}: ${c.to}`)).join("; ") },
  ], rows);
});
