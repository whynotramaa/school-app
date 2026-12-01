import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import type { Role } from "@campus/core/roles";
import { action, reads, UserError } from "@/server/action";
import type { Ctx } from "@/server/context";

export type Params = Record<string, string | string[] | undefined>;

export const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

export const isoParam = (value: string | string[] | undefined) => {
  const v = one(value);
  return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
};

const params = z.record(z.string(), z.union([z.string(), z.array(z.string())]).optional()).default({});

export function loader<R>(roles: readonly Role[] | null, run: (ctx: Ctx, q: Params) => Promise<R>, { year = true } = {}) {
  const fn = action(roles, params, async (q, ctx) => {
    if (year && !ctx.year) throw new UserError("Your school has no current academic year yet.");
    return run(ctx, q);
  });
  reads.add(fn);
  return fn;
}

const uuid = z.uuid();

export function need(q: Params, key = "id") {
  const value = one(q[key]);
  if (!value || !uuid.safeParse(value).success) notFound();
  return value;
}
