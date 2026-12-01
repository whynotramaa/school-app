import { useState } from "react";
import { formatBs, todayIso } from "@campus/core/bs";
import { pickDocument } from "~/lib/files";
import { asFile, type Upload } from "~/lib/rpc";
import { Button, DateField, Field, FormSheet, Row, Select, TextField, useForm, type Option } from "~/ui";

export const dates = (r: { startsOn: string; endsOn: string }) => `${formatBs(r.startsOn, "short")}${r.endsOn === r.startsOn ? "" : ` to ${formatBs(r.endsOn, "short")}`}`;

export function StudentLeaveSheet({ open, onClose, students, studentId }: { open: boolean; onClose: () => void; students?: Option[]; studentId?: string }) {
  const f = useForm({ studentId: studentId ?? "", startsOn: todayIso(), endsOn: todayIso(), reason: "" });
  const [file, setFile] = useState<Upload | null>(null);
  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={students ? "Record leave request" : "Ask for leave"}
      description={students ? "Enter what the guardian asked for. The class teacher or a leader approves it." : "Your class teacher gets the request."}
      submitLabel={students ? "Save request" : "Send request"}
      success="Request saved"
      action="leave.recordStudentLeave"
      input={() => ({ ...f.values, attachment: file ? asFile(file) : undefined })}
      onDone={() => { f.reset(); setFile(null); }}
    >
      {(errors) => (
        <>
          {students && <Select label="Student" placeholder="Choose a student" value={f.values.studentId} options={students} onChange={(v) => f.set("studentId", v)} error={errors.studentId} searchable />}
          <DateField label="From" value={f.values.startsOn} onChange={(v) => f.setValues((x) => ({ ...x, startsOn: v, endsOn: x.endsOn < v ? v : x.endsOn }))} error={errors.startsOn} required />
          <DateField label="To" value={f.values.endsOn} onChange={(v) => f.set("endsOn", v)} error={errors.endsOn} required />
          <TextField label="Reason" placeholder="Fever, doctor advised rest" {...f.text("reason")} multiline error={errors.reason} required />
          <Field label="Attachment" hint="A doctor's note or letter, as PDF or photo" error={errors.attachment}>
            {file ? (
              <Row title={file.name} icon="file" trailing={<Button label="Remove" size="sm" variant="ghost" onPress={() => setFile(null)} />} chevron={false} last />
            ) : (
              <Button label="Add attachment" variant="secondary" icon="upload" onPress={async () => setFile(await pickDocument(["application/pdf", "image/png", "image/jpeg", "image/webp"]))} />
            )}
          </Field>
        </>
      )}
    </FormSheet>
  );
}
