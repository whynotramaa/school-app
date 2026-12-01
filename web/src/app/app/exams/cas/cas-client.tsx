"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button, EmptyState, SearchField, Select, TextField } from "@/campus";
import { saveCas } from "../actions";

type Option = { value: string; label: string };
type Student = { id: string; rollNo: number | null; name: string };

const LEVELS = [
  { value: "1", label: "1 Beginning" },
  { value: "2", label: "2 Developing" },
  { value: "3", label: "3 Proficient" },
  { value: "4", label: "4 Exceeding" },
];

export function CasClient({ termId, sectionId, subjectId, terms, sections, subjects, students, indicators: initial, ratings: initialRatings }: {
  termId: string;
  sectionId: string;
  subjectId: string;
  terms: Option[];
  sections: Option[];
  subjects: Option[];
  students: Student[];
  indicators: string[];
  ratings: Record<string, number>;
}) {
  const router = useRouter();
  const [extra, setExtra] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [find, setFind] = useState("");
  const [ratings, setRatings] = useState(initialRatings);
  const indicators = [...initial, ...extra.filter((e) => !initial.includes(e))];

  const go = (patch: Record<string, string>) => {
    const next = new URLSearchParams({ term: termId, section: sectionId, subject: subjectId, ...patch });
    router.push(`/app/exams/cas?${next}`);
  };

  async function rate(studentId: string, indicator: string, value: string) {
    const key = `${studentId}|${indicator}`;
    const rating = value === "" ? null : Number(value);
    const before = ratings[key];
    setRatings((r) => {
      const { [key]: _, ...rest } = r;
      return rating == null ? rest : { ...rest, [key]: rating };
    });
    const result = await saveCas({ termId, sectionId, subjectId, studentId, indicator, rating });
    if (!result.ok) {
      toast.error(result.error);
      setRatings((r) => (before == null ? Object.fromEntries(Object.entries(r).filter(([k]) => k !== key)) : { ...r, [key]: before }));
    }
  }

  function addIndicator() {
    const name = draft.trim();
    if (!name || indicators.includes(name)) return;
    setExtra((e) => [...e, name]);
    setDraft("");
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-3">
        <Select aria-label="Term" value={termId} onChange={(e) => go({ term: e.target.value })} options={terms} className="w-48" />
        <Select aria-label="Section" value={sectionId} onChange={(e) => go({ section: e.target.value, subject: "" })} options={sections} className="w-48" />
        <Select aria-label="Subject" value={subjectId} onChange={(e) => go({ subject: e.target.value })} options={subjects} className="w-56" />
      </div>
      {!subjectId ? (
        <div className="cp-card"><EmptyState module="exams" title="This grade has no subjects" body="Link subjects to the grade in school setup." /></div>
      ) : students.length === 0 ? (
        <div className="cp-card"><EmptyState module="exams" title="No students in this section" body="Students appear once they are enrolled for this year." /></div>
      ) : (
        <>
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              addIndicator();
            }}
          >
            <TextField label="New indicator" placeholder="Reads aloud with confidence" value={draft} onChange={(e) => setDraft(e.target.value)} className="w-80" />
            <Button type="submit" variant="secondary" icon="plus">Add indicator</Button>
          </form>
          {indicators.length === 0 ? (
            <div className="cp-card"><EmptyState module="exams" title="No indicators yet" body="Add an indicator such as reads aloud with confidence. Each one becomes a column to rate from 1 to 4." /></div>
          ) : (
            <div className="cp-card !p-0 overflow-x-auto">
              <div className="p-4"><SearchField placeholder="Search students" value={find} onChange={(e) => setFind(e.target.value)} className="max-w-80" /></div>
              <table className="w-full min-w-[640px] text-left">
                <thead>
                  <tr className="label2 text-ink-3">
                    <th className="w-20 px-6 py-3 font-medium">Roll</th>
                    <th className="px-3 py-3 font-medium">Student</th>
                    {indicators.map((i) => <th key={i} className="min-w-44 px-3 py-3 font-medium">{i}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {students.filter((s) => s.name.toLowerCase().includes(find.trim().toLowerCase())).map((s) => (
                    <tr key={s.id} className="border-t border-line">
                      <td className="cp-num px-6 py-2 text-ink-2">{s.rollNo ?? ""}</td>
                      <td className="label1 px-3 py-2">{s.name}</td>
                      {indicators.map((i) => (
                        <td key={i} className="px-3 py-2">
                          <Select aria-label={`${s.name}, ${i}`} placeholder="Not rated" value={String(ratings[`${s.id}|${i}`] ?? "")} onChange={(e) => rate(s.id, i, e.target.value)} options={LEVELS} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
