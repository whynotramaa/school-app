import { useState } from "react";
import { View } from "react-native";
import { asFile } from "~/lib/rpc";
import { AttachmentField, Button, FormSheet, IconButton, Segmented, Select, Text, TextField, useForm, type Attachment, type Option } from "~/ui";

type Kind = "update" | "material" | "question" | "poll";

const KINDS: { value: Kind; label: string }[] = [
  { value: "update", label: "Update" },
  { value: "material", label: "Material" },
  { value: "question", label: "Questions" },
  { value: "poll", label: "Poll" },
];

const PROMPT: Record<Kind, [string, string]> = {
  update: ["Message", "Tomorrow's class moves to the science lab."],
  material: ["What is it?", "Chapter 5 notes and the worked examples."],
  question: ["Questions to prepare", "1. Define photosynthesis.\n2. Draw the parts of a leaf."],
  poll: ["Question", "Which day suits the revision class?"],
};

export function Composer({ sectionId, label, subjects, onClose }: { sectionId: string; label: string; subjects: Option[]; onClose: () => void }) {
  const f = useForm({ kind: "update" as Kind, subjectId: "", body: "" });
  const [options, setOptions] = useState(["", ""]);
  const [items, setItems] = useState<Attachment[]>([]);
  const kind = f.values.kind;
  return (
    <FormSheet
      open
      onClose={onClose}
      title={`Post to ${label}`}
      description="Everyone in the class sees it in their classroom."
      submitLabel={kind === "poll" ? "Start poll" : "Post"}
      success="Posted to the class"
      action="classroom.post"
      input={() => ({
        sectionId,
        ...f.values,
        options: kind === "poll" ? options.map((o) => o.trim()).filter(Boolean) : [],
        files: kind === "poll" ? [] : items.flatMap((i) => (i.upload ? [asFile(i.upload)] : [])),
      })}
    >
      {(errors) => (
        <>
          <Segmented value={kind} onChange={(v) => f.set("kind", v)} label="Post type" options={KINDS} />
          {subjects.length > 0 && <Select label="Subject" value={f.values.subjectId} placeholder="Whole class" options={[{ value: "", label: "Whole class" }, ...subjects]} onChange={(v) => f.set("subjectId", v)} error={errors.subjectId} />}
          <TextField label={PROMPT[kind][0]} placeholder={PROMPT[kind][1]} {...f.text("body")} multiline error={errors.body} required />
          {kind === "poll" ? (
            <View style={{ gap: 12 }}>
              <Text v="label2" color="textSecondary">Options</Text>
              {options.map((o, i) => (
                <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <TextField value={o} onChangeText={(v) => setOptions((all) => all.map((x, j) => (j === i ? v : x)))} placeholder={`Option ${i + 1}`} accessibilityLabel={`Option ${i + 1}`} />
                  </View>
                  {options.length > 2 && <IconButton icon="x" label={`Remove option ${i + 1}`} onPress={() => setOptions((all) => all.filter((_, j) => j !== i))} />}
                </View>
              ))}
              {options.length < 6 && <Button label="Add option" icon="plus" variant="secondary" size="sm" onPress={() => setOptions((all) => [...all, ""])} />}
              {errors.options ? <Text v="body3" color="error">{errors.options}</Text> : null}
            </View>
          ) : (
            <AttachmentField items={items} onChange={setItems} error={errors.files} />
          )}
        </>
      )}
    </FormSheet>
  );
}
