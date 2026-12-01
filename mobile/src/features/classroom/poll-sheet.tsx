import { useState } from "react";
import { View } from "react-native";
import { Button, FormSheet, IconButton, Text, TextField, ToggleChip, useForm } from "~/ui";

export function PollSheet({ sectionId, subjectId = "", onClose }: { sectionId: string; subjectId?: string; onClose: () => void }) {
  const f = useForm({ body: "" });
  const [options, setOptions] = useState(["", ""]);
  const [multi, setMulti] = useState(false);
  return (
    <FormSheet
      open
      onClose={onClose}
      title="New poll"
      description="Everyone in the class can vote. Results show after voting."
      submitLabel="Send poll"
      action="classroom.chatPoll"
      input={() => ({ sectionId, subjectId, body: f.values.body, multi, options: options.map((o) => o.trim()).filter(Boolean) })}
    >
      {(errors) => (
        <>
          <TextField label="Question" placeholder="Which day suits the revision class?" {...f.text("body")} error={errors.body} required />
          <View style={{ gap: 12 }}>
            <Text v="label2" color="textSecondary">Options</Text>
            {options.map((o, i) => (
              <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <TextField value={o} onChangeText={(v) => setOptions((all) => all.map((x, j) => (j === i ? v : x)))} placeholder={`Option ${i + 1}`} accessibilityLabel={`Option ${i + 1}`} returnKeyType="next" />
                </View>
                {options.length > 2 && <IconButton icon="x" label={`Remove option ${i + 1}`} onPress={() => setOptions((all) => all.filter((_, j) => j !== i))} />}
              </View>
            ))}
            {options.length < 6 && <Button label="Add option" icon="plus" variant="secondary" size="sm" onPress={() => setOptions((all) => [...all, ""])} />}
            {errors.options ? <Text v="body3" color="error">{errors.options}</Text> : null}
          </View>
          <View style={{ flexDirection: "row" }}>
            <ToggleChip label="Allow multiple answers" on={multi} onPress={() => setMulti((v) => !v)} />
          </View>
        </>
      )}
    </FormSheet>
  );
}
