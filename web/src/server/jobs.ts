import { and, eq, lte, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { jobs } from "@/db/schema";
import { sendEmail, type Email } from "@/lib/email";

export type JobPayloads = {
  email: Email;
};

export type JobKind = keyof JobPayloads;

const handlers: { [K in JobKind]: (payload: JobPayloads[K]) => Promise<void> } = {
  email: sendEmail,
};

export function enqueue<K extends JobKind>(
  runner: Tx | typeof db,
  kind: K,
  payload: JobPayloads[K],
  options: { runAt?: Date; dedupeKey?: string } = {},
) {
  return runner.insert(jobs).values({ kind, payload, ...options }).onConflictDoNothing({ target: jobs.dedupeKey });
}

const MAX_ATTEMPTS = 5;

export async function runNextJob() {
  const claimed = await db.execute<{ id: string; kind: JobKind; payload: unknown; attempts: number }>(sql`
    update jobs set status = 'running', attempts = attempts + 1, updated_at = now()
    where id = (
      select id from jobs where status = 'queued' and run_at <= now()
      order by run_at for update skip locked limit 1
    )
    returning id, kind, payload, attempts`);
  const job = claimed.rows[0];
  if (!job) return false;
  try {
    await (handlers[job.kind] as (p: unknown) => Promise<void>)(job.payload);
    await db.update(jobs).set({ status: "done", lastError: null }).where(eq(jobs.id, job.id));
  } catch (error) {
    const dead = job.attempts >= MAX_ATTEMPTS;
    await db
      .update(jobs)
      .set({
        status: dead ? "dead" : "queued",
        lastError: String(error),
        runAt: new Date(Date.now() + 2 ** job.attempts * 30_000),
      })
      .where(and(eq(jobs.id, job.id), lte(jobs.attempts, MAX_ATTEMPTS)));
  }
  return true;
}
