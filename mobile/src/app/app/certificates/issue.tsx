import { useState } from "react";
import { KIND_OPTIONS, type CertificateKind, type FieldSpec } from "@campus/core/certificates";
import { studentOptions } from "~/features/students/picker";
import { go } from "~/lib/navigation";
import { useAct, useLoad } from "~/lib/query";
import { Banner, Button, Card, Page, Select, Text, TextField } from "~/ui";

type Field = FieldSpec & { value: string };

export default function IssueCertificate() {
  const q = useLoad("certificates.issueForm");
  const [studentId, setStudentId] = useState("");
  const [kind, setKind] = useState<CertificateKind>("character");
  const [examId, setExamId] = useState("");
  const [fields, setFields] = useState<Field[]>([]);
  const prefill = useAct("certificates.prefillCertificate", { quiet: true, onSuccess: setFields });
  const issue = useAct("certificates.issueCertificate", { success: "Certificate issued", onSuccess: ({ id }) => go(`/app/certificates/${id}`) });
  const load = (next: { studentId: string; kind: CertificateKind; examId: string }) => {
    setStudentId(next.studentId);
    setKind(next.kind);
    setExamId(next.examId);
    if (next.studentId) prefill.run({ studentId: next.studentId, kind: next.kind, examId: next.examId || null });
    else setFields([]);
  };
  return (
    <Page q={q} title="Issue certificate">
      {(d) => (
        <>
          <Card>
            <Select label="Student" placeholder="Choose a student" value={studentId} options={studentOptions(d.students)} onChange={(v) => load({ studentId: v, kind, examId })} error={issue.errors.studentId} searchable />
            <Select label="Certificate" value={kind} options={KIND_OPTIONS} onChange={(v) => load({ studentId, kind: v as CertificateKind, examId })} />
            {kind === "marksheet" && <Select label="Exam" placeholder="Choose a published exam" value={examId} options={d.exams} onChange={(v) => load({ studentId, kind, examId: v })} error={issue.errors.examId} />}
          </Card>
          {kind === "marksheet" && d.exams.length === 0 && <Banner tone="info" title="No published exams">Marksheet copies come from published exam results.</Banner>}
          {studentId && fields.length > 0 && (
            <Card>
              <Text v="body2" color="textSecondary">These details come from the student's record. Edit anything before issuing.</Text>
              {fields.map((f, i) => (
                <TextField key={f.key} label={f.label} value={f.value} multiline={f.multiline} onChangeText={(v) => setFields((all) => all.map((x, j) => (j === i ? { ...x, value: v } : x)))} error={issue.errors[`fields.${f.key}`]} />
              ))}
            </Card>
          )}
          <Button label="Issue certificate" size="lg" loading={issue.pending} disabled={!studentId || fields.length === 0 || prefill.pending} onPress={() => issue.run({ studentId, kind, examId: examId || null, fields: Object.fromEntries(fields.map((f) => [f.key, f.value])) })} block />
        </>
      )}
    </Page>
  );
}
