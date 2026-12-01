"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Banner, Button, Select, TextField } from "@/campus";
import { TextArea } from "@/components/kit/fields";
import { useAction } from "@/components/kit/use-action";
import { KIND_OPTIONS, type CertificateKind, type FieldSpec } from "@campus/core/certificates";
import { StudentPicker, type PickStudent } from "../../front-office/student-picker";
import { issueCertificate, prefillCertificate } from "../actions";

type Field = FieldSpec & { value: string };

export function IssueClient({ students, exams }: { students: PickStudent[]; exams: { value: string; label: string }[] }) {
  const router = useRouter();
  const [studentId, setStudentId] = useState("");
  const [kind, setKind] = useState<CertificateKind>("character");
  const [examId, setExamId] = useState("");
  const [fields, setFields] = useState<Field[]>([]);
  const [version, setVersion] = useState(0);

  const prefill = useAction(prefillCertificate, {
    onSuccess: (data) => {
      setFields(data);
      setVersion((v) => v + 1);
    },
  });
  const issue = useAction(issueCertificate, { success: "Certificate issued", onSuccess: ({ id }) => router.push(`/app/certificates/${id}/print`) });

  function load(next: { studentId: string; kind: CertificateKind; examId: string }) {
    setStudentId(next.studentId);
    setKind(next.kind);
    setExamId(next.examId);
    if (next.studentId) prefill.run({ studentId: next.studentId, kind: next.kind, examId: next.examId || null });
    else setFields([]);
  }

  return (
    <form onSubmit={issue.onSubmit} className="cp-card flex flex-col gap-6 sm:p-8">
      <StudentPicker students={students} value={studentId} onChange={(id) => load({ studentId: id, kind, examId })} error={issue.errors.studentId} />
      <Select name="kind" label="Certificate" value={kind} onChange={(e) => load({ studentId, kind: e.target.value as CertificateKind, examId })} options={KIND_OPTIONS} />
      {kind === "marksheet" && (
        <Select name="examId" label="Exam" placeholder="Choose a published exam" value={examId} onChange={(e) => load({ studentId, kind, examId: e.target.value })} options={exams} error={issue.errors.examId} />
      )}
      {kind === "marksheet" && exams.length === 0 && <Banner tone="info" title="No published exams">Marksheet copies come from published exam results.</Banner>}
      {studentId && fields.length > 0 && (
        <div key={version} className="flex flex-col gap-6 border-t border-line pt-6">
          <p className="body2 text-ink-2">These details come from the student's record. Edit anything before issuing.</p>
          {fields.map((f) =>
            f.multiline ? (
              <TextArea key={f.key} name={`fields.${f.key}`} label={f.label} defaultValue={f.value} />
            ) : (
              <TextField key={f.key} name={`fields.${f.key}`} label={f.label} defaultValue={f.value} />
            ),
          )}
        </div>
      )}
      <div className="flex justify-end">
        <Button type="submit" loading={issue.pending} disabled={!studentId || fields.length === 0}>Issue certificate</Button>
      </div>
    </form>
  );
}
