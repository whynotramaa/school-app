import { FormSheet, DateField, Select, TextField, useForm, type Option } from "~/ui";
import { go } from "~/lib/navigation";

type Exam = { id: string; name: string; termId: string | null; scaleId: string; startsOn: string | null; endsOn: string | null };

export function ExamSheet({ open, onClose, exam, terms, scales }: { open: boolean; onClose: () => void; exam?: Exam; terms: Option[]; scales: Option[] }) {
  const f = useForm({ name: exam?.name ?? "", termId: exam?.termId ?? "", scaleId: exam?.scaleId ?? scales[0]?.value ?? "", startsOn: exam?.startsOn ?? "", endsOn: exam?.endsOn ?? "" });
  return (
    <FormSheet open={open} onClose={onClose} title={exam ? "Edit exam" : "Create exam"} submitLabel={exam ? "Save" : "Create exam"} success={exam ? "Exam saved" : "Exam created"} action="exams.saveExam" input={() => ({ id: exam?.id ?? "", ...f.values })} onDone={(r) => !exam && go(`/app/exams/${r.id}`)}>
      {(errors) => (
        <>
          <TextField label="Name" placeholder="First terminal exam" {...f.text("name")} error={errors.name} required />
          <Select label="Term" placeholder="No term" value={f.values.termId} options={terms} onChange={(v) => f.set("termId", v)} error={errors.termId} />
          <Select label="Grading scale" value={f.values.scaleId} options={scales} onChange={(v) => f.set("scaleId", v)} error={errors.scaleId} />
          <DateField label="Starts on" value={f.values.startsOn} onChange={(v) => f.set("startsOn", v)} error={errors.startsOn} />
          <DateField label="Ends on" value={f.values.endsOn} onChange={(v) => f.set("endsOn", v)} error={errors.endsOn} />
        </>
      )}
    </FormSheet>
  );
}
