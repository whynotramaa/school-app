import { Select, type Option } from "~/ui";

type Person = { id: string; name: string; sectionId: string };

export function StudentPick<P extends Person>({ sections, students, sectionId, studentId, onChange, error }: { sections: Option[]; students: P[]; sectionId: string; studentId: string; onChange: (v: { sectionId: string; studentId: string }) => void; error?: string }) {
  const inSection = students.filter((p) => p.sectionId === sectionId);
  return (
    <>
      <Select label="Section" value={sectionId} options={sections} onChange={(v) => onChange({ sectionId: v, studentId: students.find((p) => p.sectionId === v)?.id ?? "" })} />
      <Select label="Student" value={studentId} options={inSection.map((p) => ({ value: p.id, label: p.name }))} onChange={(v) => onChange({ sectionId, studentId: v })} error={error} searchable />
    </>
  );
}
