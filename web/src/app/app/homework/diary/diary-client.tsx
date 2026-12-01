"use client";

import { useState } from "react";
import { Button, Card, EmptyState, Select, Tag } from "@/campus";
import { BsDateField, TextArea } from "@/components/kit/fields";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { useNewShortcut } from "@/components/kit/use-new-shortcut";
import { formatBs, todayIso } from "@campus/core/bs";
import { removeDiary, postDiary } from "../actions";
import { ReadStatus, type ReadSplit } from "../read-status";

type Note = { id: string; on: string; body: string; teacher: string | null; section: string; total: number; split: ReadSplit };

export function DiaryClient({ sections, notes }: { sections: { value: string; label: string }[]; notes: Note[] }) {
  const [posting, setPosting] = useState(false);
  useNewShortcut(() => setPosting(true), sections.length > 0);

  if (sections.length === 0) {
    return (
      <Card>
        <EmptyState module="homework" title="No class to write a diary for" body="The diary is written by the class teacher of a section. Ask the office to set you as class teacher in setup." />
      </Card>
    );
  }

  const post = <Button icon="plus" onClick={() => setPosting(true)}>Write diary note</Button>;
  const days = [...new Set(notes.map((n) => n.on))];

  return (
    <div className="flex flex-col gap-8">
      {notes.length === 0 ? (
        <Card>
          <EmptyState module="homework" title="No diary notes yet" body="Write a short note about the day. Parents get it by email and in the app." action={post} />
        </Card>
      ) : (
        <>
          <div className="flex justify-end">{post}</div>
          {days.map((day) => (
            <section key={day}>
              <h2 className="title3 mb-3">{formatBs(day)}</h2>
              <ul className="flex flex-col gap-3">
                {notes.filter((n) => n.on === day).map((n) => (
                  <li key={n.id} className="cp-card">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Tag module="homework">{n.section}</Tag>
                        {n.teacher && <span className="body3 text-ink-3">{n.teacher}</span>}
                      </div>
                      <RowMenu label="diary note" remove={{ action: removeDiary, id: n.id, what: "Diary note" }} />
                    </div>
                    <p className="body1 whitespace-pre-wrap">{n.body}</p>
                    <details className="mt-5 border-t border-line pt-4">
                      <summary className="label2 cursor-pointer text-ink-2">{n.split.read.length} of {n.total} read</summary>
                      <div className="mt-4"><ReadStatus split={n.split} /></div>
                    </details>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
      {posting && (
        <FormDialog open onOpenChange={setPosting} title="Write diary note" description="Parents of the section get this by email." submitLabel="Post note" success="Diary note posted" action={postDiary}>
          {(errors) => (
            <>
              <Select name="sectionId" label="Section" options={sections} defaultValue={sections[0].value} error={errors.sectionId} />
              <BsDateField name="on" label="Date" defaultValue={todayIso()} required error={errors.on} />
              <TextArea name="body" label="Note" placeholder="Today we finished the water cycle. Please sign the trip form." error={errors.body} required autoFocus />
            </>
          )}
        </FormDialog>
      )}
    </div>
  );
}
