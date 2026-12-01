import "server-only";
import { sql } from "drizzle-orm";
import type { Tx } from "@/db";
import { counters } from "@/db/schema";

export async function reserveNumbers(tx: Tx, schoolId: string, name: string, count: number) {
  const [row] = await tx
    .insert(counters)
    .values({ schoolId, name, value: count })
    .onConflictDoUpdate({ target: [counters.schoolId, counters.name], set: { value: sql`${counters.value} + ${count}` } })
    .returning({ value: counters.value });
  return row.value - count + 1;
}

export const nextNumber = (tx: Tx, schoolId: string, name: string) => reserveNumbers(tx, schoolId, name, 1);
