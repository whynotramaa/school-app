import { View } from "react-native";
import { openUrl, pickDocument } from "~/lib/files";
import type { Upload } from "~/lib/rpc";
import { Button, IconButton } from "./button";
import { Field } from "./fields";
import { Row } from "./row";

export type Attachment = { key?: string; name: string; upload?: Upload };

export function AttachmentField({ items, onChange, max = 5, label = "Files", error }: { items: Attachment[]; onChange: (a: Attachment[]) => void; max?: number; label?: string; error?: string }) {
  return (
    <Field label={label} error={error} hint={`Up to ${max} files`}>
      <View style={{ gap: 4 }}>
        {items.map((a, i) => (
          <Row key={`${a.key ?? a.upload?.uri}${i}`} title={a.name} icon="file" trailing={<IconButton icon="x" label={`Remove ${a.name}`} onPress={() => onChange(items.filter((_, j) => j !== i))} />} chevron={false} last={i === items.length - 1} />
        ))}
        {items.length < max && (
          <Button
            label="Add a file"
            variant="secondary"
            icon="file"
            onPress={async () => {
              const file = await pickDocument();
              if (file) onChange([...items, { name: file.name, upload: file }]);
            }}
          />
        )}
      </View>
    </Field>
  );
}

export function FileLinks({ files: all }: { files: { name: string; url: string | null }[] }) {
  const files = all.filter((f): f is { name: string; url: string } => !!f.url);
  if (!files.length) return null;
  return (
    <View>
      {files.map((f, i) => (
        <Row key={f.url} title={f.name} icon="file" iconColor="brandText" onPress={() => openUrl(f.url)} last={i === files.length - 1} />
      ))}
    </View>
  );
}
