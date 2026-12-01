import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { consentForms, consentResponses, user } from "@/db/schema";
import { resolveAudience } from "@/server/audience";

export async function listConsentForms(schoolId: string) {
  const forms = await db.select().from(consentForms).where(eq(consentForms.schoolId, schoolId)).orderBy(desc(consentForms.closesOn));
  const responses = forms.length ? await db.select({ formId: consentResponses.formId, agreed: consentResponses.agreed }).from(consentResponses).where(and(eq(consentResponses.schoolId, schoolId), inArray(consentResponses.formId, forms.map((f) => f.id)))) : [];
  const resolved = await Promise.all(forms.map((f) => resolveAudience(schoolId, f.audience)));
  return forms.map((f, i) => {
    const mine = responses.filter((r) => r.formId === f.id);
    return { id: f.id, title: f.title, closesOn: f.closesOn, label: resolved[i].label, total: resolved[i].students.length, yes: mine.filter((r) => r.agreed).length, no: mine.filter((r) => !r.agreed).length };
  });
}

export async function consentDetail(schoolId: string, id: string) {
  const [form] = await db.select().from(consentForms).where(and(eq(consentForms.id, id), eq(consentForms.schoolId, schoolId)));
  if (!form) return null;
  const [resolved, responses] = await Promise.all([
    resolveAudience(schoolId, form.audience),
    db
      .select({ studentId: consentResponses.studentId, agreed: consentResponses.agreed, at: consentResponses.updatedAt, by: user.name })
      .from(consentResponses)
      .innerJoin(user, eq(consentResponses.respondedBy, user.id))
      .where(and(eq(consentResponses.schoolId, schoolId), eq(consentResponses.formId, id))),
  ]);
  const byStudent = new Map(responses.map((r) => [r.studentId, r]));
  const rows = resolved.students.map((s) => {
    const r = byStudent.get(s.id);
    return { id: s.id, name: s.name, admissionNo: s.admissionNo, section: s.section, answer: r ? (r.agreed ? ("yes" as const) : ("no" as const)) : ("none" as const), by: r?.by ?? null, at: r?.at.toISOString() ?? null };
  });
  return { form: { id: form.id, title: form.title, body: form.body, closesOn: form.closesOn, label: resolved.label }, rows };
}
