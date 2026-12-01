import "server-only";
import { and, eq, inArray, or } from "drizzle-orm";
import type { Tx } from "@/db";
import { guardians, studentGuardians } from "@/db/schema";

export const normalizePhone = (phone: string | null | undefined) => {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits || null;
};

export type GuardianInput = { name: string; relation: string; phone: string | null; email: string | null; occupation?: string | null };

const identity = (g: { phone: string | null; email: string | null }) => normalizePhone(g.phone) ?? g.email?.toLowerCase() ?? null;

export async function linkGuardians(tx: Tx, schoolId: string, links: { studentId: string; guardian: GuardianInput; isPrimary: boolean }[]) {
  const phones = [...new Set(links.map((l) => normalizePhone(l.guardian.phone)).filter((p): p is string => !!p))];
  const emails = [...new Set(links.map((l) => l.guardian.email?.toLowerCase()).filter((e): e is string => !!e))];
  const existing = phones.length || emails.length
    ? await tx
        .select({ id: guardians.id, phone: guardians.phone, email: guardians.email })
        .from(guardians)
        .where(and(eq(guardians.schoolId, schoolId), or(phones.length ? inArray(guardians.phone, phones) : undefined, emails.length ? inArray(guardians.email, emails) : undefined)))
    : [];

  const byIdentity = new Map<string, string>();
  for (const g of existing) {
    if (g.phone) byIdentity.set(g.phone, g.id);
    if (g.email) byIdentity.set(g.email, g.id);
  }

  const reused = new Set<string>();
  const toCreate = new Map<string, GuardianInput>();
  for (const { guardian } of links) {
    const key = identity(guardian);
    if (key && byIdentity.has(key)) reused.add(key);
    else toCreate.set(key ?? crypto.randomUUID(), guardian);
  }

  if (toCreate.size) {
    const created = await tx
      .insert(guardians)
      .values([...toCreate.values()].map((g) => ({ schoolId, name: g.name, phone: normalizePhone(g.phone), email: g.email?.toLowerCase() ?? null, occupation: g.occupation ?? null })))
      .returning({ id: guardians.id });
    [...toCreate.keys()].forEach((key, i) => byIdentity.set(key, created[i].id));
  }

  await tx
    .insert(studentGuardians)
    .values(links.map((l) => ({ schoolId, studentId: l.studentId, guardianId: byIdentity.get(identity(l.guardian) ?? "")!, relation: l.guardian.relation, isPrimary: l.isPrimary })).filter((l) => l.guardianId))
    .onConflictDoNothing();

  return { reusedCount: reused.size };
}

export async function linkGuardian(tx: Tx, schoolId: string, studentId: string, guardian: GuardianInput, isPrimary: boolean) {
  const key = identity(guardian);
  const [match] = key
    ? await tx.select({ id: guardians.id }).from(guardians).where(and(eq(guardians.schoolId, schoolId), or(eq(guardians.phone, key), eq(guardians.email, key)))).limit(1)
    : [];
  const guardianId =
    match?.id ??
    (await tx.insert(guardians).values({ schoolId, name: guardian.name, phone: normalizePhone(guardian.phone), email: guardian.email?.toLowerCase() ?? null, occupation: guardian.occupation ?? null }).returning({ id: guardians.id }))[0].id;
  await tx
    .insert(studentGuardians)
    .values({ schoolId, studentId, guardianId, relation: guardian.relation, isPrimary })
    .onConflictDoUpdate({ target: [studentGuardians.studentId, studentGuardians.guardianId], set: { relation: guardian.relation } });
  return { guardianId, reused: !!match };
}
