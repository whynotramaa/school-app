type PickStudent = { id: string; name: string; admissionNo: string; section: string | null };

export const studentOptions = (students: PickStudent[]) => students.map((s) => ({ value: s.id, label: `${s.name} · ${s.section ?? "No section"} · ${s.admissionNo}` }));
