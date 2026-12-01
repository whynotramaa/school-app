import { useState } from "react";
import { formatBs, todayIso } from "@campus/core/bs";
import { ReadStatus } from "~/features/homework/read-status";
import { useAct, useLoad } from "~/lib/query";
import { Button, Card, confirm, DateField, Empty, FormSheet, IconButton, Page, Select, Sheet, Text, TextField, useForm, useSheet } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"homework.diary">>["data"]>;
type Note = Data["notes"][number];

export default function Diary() {
  const q = useLoad("homework.diary");
  const post = useSheet();
  const [reads, setReads] = useState<Note | null>(null);
  const remove = useAct("homework.removeDiary", { success: "Diary note removed" });
  return (
    <Page q={q} title="Class diary" headerRight={q.data?.sections.length ? () => <IconButton icon="plus" label="Write diary note" onPress={() => post.show()} /> : undefined}>
      {(d) =>
        !d.sections.length ? (
          <Empty module="homework" title="Only class teachers write the diary" body="When you're made class teacher of a section, you can send a daily note to its guardians here." />
        ) : (
          <>
            <Button label="Write diary note" icon="edit" onPress={() => post.show()} block />
            {d.notes.length === 0 && <Empty module="homework" title="No diary notes yet" body="Send a short note about the day. Guardians get it by email." />}
            {d.notes.map((n) => (
              <Card key={n.id}>
                <Text v="label3" color="textTertiary">{n.section} · {formatBs(n.on)}{n.teacher ? ` · ${n.teacher}` : ""}</Text>
                <Text v="body1" selectable>{n.body}</Text>
                <Button label={`${n.split.read.length} of ${n.total} read`} variant="ghost" size="sm" icon="eye" onPress={() => setReads(n)} />
                <Button label="Remove" variant="ghost" size="sm" icon="trash" onPress={() => confirm("Remove this note?", "Guardians won't see it anymore.", "Remove", () => remove.run({ id: n.id }))} />
              </Card>
            ))}
            <PostDiary open={post.open} onClose={post.close} sections={d.sections} />
            <Sheet open={!!reads} onClose={() => setReads(null)} title="Who read it">
              {reads && <ReadStatus split={reads.split} />}
            </Sheet>
          </>
        )
      }
    </Page>
  );
}

function PostDiary({ open, onClose, sections }: { open: boolean; onClose: () => void; sections: Data["sections"] }) {
  const f = useForm({ sectionId: sections[0]?.value ?? "", on: todayIso(), body: "" });
  return (
    <FormSheet open={open} onClose={onClose} title="Write diary note" description="Guardians of the section get it by email." submitLabel="Send" success="Diary note sent" action="homework.postDiary" input={() => f.values} onDone={() => f.reset()}>
      {(errors) => (
        <>
          <Select label="Section" value={f.values.sectionId} options={sections} onChange={(v) => f.set("sectionId", v)} error={errors.sectionId} />
          <DateField label="Date" value={f.values.on} onChange={(v) => f.set("on", v)} error={errors.on} required />
          <TextField label="Note" placeholder="Today we finished the water cycle. Please sign the trip form." {...f.text("body")} multiline error={errors.body} required />
        </>
      )}
    </FormSheet>
  );
}
