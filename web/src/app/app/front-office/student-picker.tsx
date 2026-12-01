"use client";

import { useMemo, useState } from "react";
import { SearchField, Select } from "@/campus";

export type PickStudent = { id: string; name: string; admissionNo: string; section: string | null };

export function StudentPicker({ students, value, onChange, error }: { students: PickStudent[]; value: string; onChange: (id: string) => void; error?: string }) {
  const [query, setQuery] = useState("");
  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hits = students.filter((s) => !q || s.name.toLowerCase().includes(q) || s.admissionNo.toLowerCase().includes(q));
    const picked = students.find((s) => s.id === value);
    const list = hits.slice(0, 50);
    if (picked && !list.includes(picked)) list.unshift(picked);
    return list.map((s) => ({ value: s.id, label: `${s.name} · ${s.section ?? "No section"} · ${s.admissionNo}` }));
  }, [students, query, value]);

  return (
    <div className="flex flex-col gap-3">
      <SearchField placeholder="Search name or admission no." value={query} onChange={(e) => setQuery(e.target.value)} />
      <Select name="studentId" aria-label="Student" placeholder="Choose a student" value={value} onChange={(e) => onChange(e.target.value)} options={options} error={error} />
    </div>
  );
}
