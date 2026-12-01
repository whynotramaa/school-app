import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import { db } from "@/db";
import type { Ctx } from "@/server/context";
import { UserError } from "@/server/action";

type Scoped = PgTable & { id: AnyPgColumn; schoolId: AnyPgColumn };
type Values<T extends Scoped> = Omit<T["$inferInsert"], "id" | "schoolId">;

export async function saveScoped<T extends Scoped>(table: T, ctx: Ctx, id: string | undefined, values: Values<T>) {
  if (!id) {
    const [row] = await db.insert(table).values({ ...values, schoolId: ctx.schoolId } as T["$inferInsert"]).returning({ id: table.id });
    return row.id as string;
  }
  const updated = await db
    .update(table)
    .set(values as Partial<T["$inferInsert"]>)
    .where(and(eq(table.id, id), eq(table.schoolId, ctx.schoolId)))
    .returning({ id: table.id });
  if (!updated.length) throw new UserError("That record no longer exists.");
  return id;
}

export async function removeScoped<T extends Scoped>(table: T, ctx: Ctx, id: string) {
  try {
    await db.delete(table).where(and(eq(table.id, id), eq(table.schoolId, ctx.schoolId)));
  } catch (error) {
    if ((error as { cause?: { code?: string } }).cause?.code === "23503") throw new UserError("It's still in use. Remove what depends on it first.");
    throw error;
  }
}

export async function ownedIds<T extends Scoped>(table: T, ctx: Ctx, ids: string[]) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return;
  const rows = await db.select({ id: table.id }).from(table as PgTable).where(and(eq(table.schoolId, ctx.schoolId), inArray(table.id, unique)));
  if (rows.length !== unique.length) throw new UserError("Some of the selected records don't belong to this school.");
}
