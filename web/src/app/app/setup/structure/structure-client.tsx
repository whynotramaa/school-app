"use client";

import { useState } from "react";
import { Avatar, Button, Select, TextField } from "@/campus";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { removeGrade, removeSection, removeStream, saveGrade, saveSection, saveStream } from "../actions";

type Option = { value: string; label: string };
type Grade = { id: string; name: string; position: number; levelId: string; levelName: string };
type Section = { id: string; name: string; gradeId: string; classTeacherId: string | null; roomId: string | null };
type Stream = { id: string; name: string };

type Props = {
  levels: { id: string; name: string }[];
  grades: Grade[];
  sections: Section[];
  streams: Stream[];
  staffOptions: Option[];
  roomOptions: Option[];
  staffNames: Record<string, string>;
};

export function StructureClient({ levels, grades, sections, streams, staffOptions, roomOptions, staffNames }: Props) {
  const [gradeDialog, setGradeDialog] = useState<{ levelId: string; grade?: Grade } | null>(null);
  const [sectionDialog, setSectionDialog] = useState<{ gradeId: string; section?: Section } | null>(null);
  const [streamDialog, setStreamDialog] = useState<Stream | "new" | null>(null);
  const stream = streamDialog === "new" ? null : streamDialog;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
      <div className="flex flex-col gap-8">
        {levels.map((level) => {
          const levelGrades = grades.filter((g) => g.levelId === level.id);
          return (
            <section key={level.id}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="title2">{level.name}</h2>
                <Button size="sm" variant="ghost" icon="plus" onClick={() => setGradeDialog({ levelId: level.id })}>Add grade</Button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {levelGrades.map((grade) => {
                  const gradeSections = sections.filter((s) => s.gradeId === grade.id);
                  return (
                    <article key={grade.id} className="cp-card flex flex-col p-0">
                      <div className="flex items-center gap-2 px-5 pt-5 pb-4">
                        <h3 className="title3 flex-1">{grade.name}</h3>
                        <RowMenu label={grade.name} onEdit={() => setGradeDialog({ levelId: level.id, grade })} remove={{ action: removeGrade, id: grade.id, what: "Grade" }} />
                      </div>
                      <ul className="flex-1">
                        {gradeSections.map((section) => (
                          <li key={section.id} className="flex items-center gap-3 border-t border-line px-5 py-3.5">
                            <span className="grid size-8 place-items-center rounded-lg bg-bg-secondary font-semibold">{section.name}</span>
                            <span className="body3 min-w-0 flex-1 truncate text-ink-2">
                              {section.classTeacherId ? (
                                <span className="inline-flex items-center gap-1.5 text-ink"><Avatar name={staffNames[section.classTeacherId] ?? "?"} size={20} />{staffNames[section.classTeacherId]}</span>
                              ) : "No class teacher"}
                            </span>
                            <RowMenu label={`${grade.name} ${section.name}`} onEdit={() => setSectionDialog({ gradeId: grade.id, section })} remove={{ action: removeSection, id: section.id, what: "Section" }} />
                          </li>
                        ))}
                      </ul>
                      <button type="button" onClick={() => setSectionDialog({ gradeId: grade.id })} className="label2 flex items-center gap-1.5 border-t border-line px-5 py-3.5 text-left text-brand-text transition-colors hover:bg-hover">
                        + Add section
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <aside>
        <div className="cp-card sticky top-6 p-0">
          <div className="flex items-center justify-between px-4 pt-4 pb-2">
            <h2 className="title3">+2 streams</h2>
            <Button size="sm" variant="ghost" icon="plus" onClick={() => setStreamDialog("new")}>Add</Button>
          </div>
          <ul>
            {streams.map((s) => (
              <li key={s.id} className="flex items-center gap-2 border-t border-line px-5 py-3.5">
                <span className="label1 flex-1">{s.name}</span>
                <RowMenu label={s.name} onEdit={() => setStreamDialog(s)} remove={{ action: removeStream, id: s.id, what: "Stream" }} />
              </li>
            ))}
          </ul>
          <p className="body3 border-t border-line px-5 py-3.5 text-ink-2">Streams decide which subjects a Grade 11 or 12 student takes.</p>
        </div>
      </aside>

      <FormDialog open={!!gradeDialog} onOpenChange={(o) => !o && setGradeDialog(null)} title={gradeDialog?.grade ? "Edit grade" : "Add grade"} submitLabel="Save grade" success="Grade saved" action={saveGrade}>
        {(errors) =>
          gradeDialog && (
            <>
              <input type="hidden" name="id" value={gradeDialog.grade?.id ?? ""} />
              <Select name="levelId" label="Level" defaultValue={gradeDialog.levelId} options={levels.map((l) => ({ value: l.id, label: l.name }))} />
              <div className="grid grid-cols-[1fr_96px] gap-4">
                <TextField name="name" label="Name" placeholder="Grade 6" defaultValue={gradeDialog.grade?.name} error={errors.name} required />
                <TextField name="position" label="Order" inputMode="numeric" defaultValue={gradeDialog.grade?.position ?? grades.length} error={errors.position} />
              </div>
            </>
          )
        }
      </FormDialog>

      <FormDialog open={!!sectionDialog} onOpenChange={(o) => !o && setSectionDialog(null)} title={sectionDialog?.section ? "Edit section" : "Add section"} submitLabel="Save section" success="Section saved" action={saveSection}>
        {(errors) =>
          sectionDialog && (
            <>
              <input type="hidden" name="id" value={sectionDialog.section?.id ?? ""} />
              <input type="hidden" name="gradeId" value={sectionDialog.gradeId} />
              <TextField name="name" label="Section name" placeholder="A" defaultValue={sectionDialog.section?.name} error={errors.name} required />
              <Select name="classTeacherId" label="Class teacher" placeholder="Not assigned" defaultValue={sectionDialog.section?.classTeacherId ?? ""} options={staffOptions} hint={staffOptions.length ? undefined : "Add staff first to choose a class teacher."} />
              <Select name="roomId" label="Home room" placeholder="Not assigned" defaultValue={sectionDialog.section?.roomId ?? ""} options={roomOptions} />
            </>
          )
        }
      </FormDialog>

      <FormDialog open={!!streamDialog} onOpenChange={(o) => !o && setStreamDialog(null)} title={stream ? "Rename stream" : "Add stream"} submitLabel="Save" success="Stream saved" action={saveStream}>
        {(errors) => (
          <>
            <input type="hidden" name="id" value={stream?.id ?? ""} />
            <TextField name="name" label="Stream name" placeholder="Science" defaultValue={stream?.name} error={errors.name} required />
          </>
        )}
      </FormDialog>
    </div>
  );
}
