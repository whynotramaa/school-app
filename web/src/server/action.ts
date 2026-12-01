import "server-only";
import { after } from "next/server";
import { z } from "zod";
import { requireSchool, type Ctx } from "@/server/context";
import { recordAction } from "@/server/audit";
import { AUDIT_SKIP } from "@campus/core/audit";
import type { Role } from "@campus/core/roles";

import type { ActionResult } from "@campus/core/result";

export class UserError extends Error {}

export const actionRoles = new WeakMap<object, readonly Role[] | null>();
export const reads = new WeakSet<object>();

export function action<S extends z.ZodType, R>(
  roles: readonly Role[] | null,
  schema: S,
  run: (input: z.output<S>, ctx: Ctx) => Promise<R>,
) {
  const fn = async (input: z.input<S>): Promise<ActionResult<R>> => {
    const ctx = await requireSchool(roles ?? undefined);
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
      return { ok: false, error: "Check the highlighted fields.", fieldErrors };
    }
    try {
      const data = await run(parsed.data, ctx);
      if (!reads.has(fn)) after(async () => {
        const name = (await import("@/server/api")).actionName(fn);
        if (!AUDIT_SKIP.has(name)) await recordAction(ctx, name, parsed.data, data);
      });
      return { ok: true, data };
    } catch (error) {
      if (error instanceof UserError) return { ok: false, error: error.message };
      if (isUniqueViolation(error)) return { ok: false, error: "That already exists. Use a different name or number." };
      if (isRedirectOrForbidden(error)) throw error;
      console.error(error);
      return { ok: false, error: "We couldn't save that. Nothing was changed. Try again." };
    }
  };
  actionRoles.set(fn, roles);
  return fn;
}

function isUniqueViolation(error: unknown) {
  const cause = (error as { cause?: { code?: string }; code?: string }) ?? {};
  return cause.code === "23505" || cause.cause?.code === "23505";
}

function isRedirectOrForbidden(error: unknown) {
  const digest = (error as { digest?: string })?.digest ?? "";
  return digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_HTTP_ERROR_FALLBACK");
}
