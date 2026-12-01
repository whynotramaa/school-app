import { useState } from "react";
import { router } from "expo-router";
import type { Output } from "~/lib/rpc";
import { DateField, FormSheet, Segmented, SwitchRow, TextField, TimeField, useForm } from "~/ui";
import { AudiencePicker, type Audience } from "./audience";

type Options = NonNullable<Output<"notices.list">["options"]>;

export function ComposeNotice({ open, onClose, options }: { open: boolean; onClose: () => void; options: Options }) {
  const f = useForm({ title: "", body: "", needsAck: false, when: "now" as "now" | "later", publishOn: "", publishTime: "08:00" });
  const [audience, setAudience] = useState<Audience>({ kind: "school" });
  return (
    <FormSheet open={open} onClose={onClose} title="New notice" submitLabel={f.values.when === "now" ? "Publish" : "Schedule"} success="Notice queued" action="notices.publishNotice" input={() => ({ ...f.values, audience })} onDone={(r) => { f.reset(); router.push(`/app/notices/${r.id}`); }}>
      {(errors) => (
        <>
          <TextField label="Title" placeholder="Annual sports day" {...f.text("title")} error={errors.title} required />
          <TextField label="Message" {...f.text("body")} multiline error={errors.body} required />
          <AudiencePicker value={audience} onChange={setAudience} options={options} error={errors.audience} />
          <SwitchRow label="Ask people to acknowledge" value={f.values.needsAck} onChange={(v) => f.set("needsAck", v)} />
          <Segmented label="When" value={f.values.when} onChange={(v) => f.set("when", v)} options={[{ value: "now", label: "Publish now" }, { value: "later", label: "Schedule" }]} />
          {f.values.when === "later" && (
            <>
              <DateField label="Day" value={f.values.publishOn} onChange={(v) => f.set("publishOn", v)} error={errors.publishOn} />
              <TimeField label="Time" value={f.values.publishTime} onChange={(v) => f.set("publishTime", v)} />
            </>
          )}
        </>
      )}
    </FormSheet>
  );
}

export function EmergencyNotice({ open, onClose, options }: { open: boolean; onClose: () => void; options: Options }) {
  const f = useForm({ title: "", body: "" });
  const [audience, setAudience] = useState<Audience>({ kind: "school" });
  return (
    <FormSheet open={open} onClose={onClose} danger title="Emergency broadcast" description="Goes out right away by email and asks guardians to check in." submitLabel="Send now" success={(r) => `Sent to ${r.recipients} people`} action="notices.sendEmergency" input={() => ({ ...f.values, audience })} onDone={(r) => { f.reset(); router.push(`/app/notices/${r.id}`); }}>
      {(errors) => (
        <>
          <TextField label="Headline" {...f.text("title")} error={errors.title} required />
          <TextField label="Message" {...f.text("body")} multiline error={errors.body} required />
          <AudiencePicker value={audience} onChange={setAudience} options={options} error={errors.audience} />
        </>
      )}
    </FormSheet>
  );
}
