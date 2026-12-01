import { useState } from "react";
import { addDays, formatBs, todayIso } from "@campus/core/bs";
import { AudiencePicker, type Audience } from "~/features/notices/audience";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { DateField, Empty, FormSheet, IconButton, ListPage, Pill, Row, TextField, useForm, useSheet } from "~/ui";

type Options = NonNullable<ReturnType<typeof useLoad<"notices.consentForms">>["data"]>["options"];

export default function ConsentForms() {
  const q = useLoad("notices.consentForms");
  const create = useSheet();
  const today = todayIso();
  return (
    <>
      <ListPage
        q={q}
        title="Consent slips"
        headerRight={() => <IconButton icon="plus" label="New consent slip" onPress={() => create.show()} />}
        rows={(d) => d.rows}
        keyOf={(r) => r.id}
        search={(r) => `${r.title} ${r.label}`}
        empty={<Empty module="notices" title="No consent slips yet" body="Ask guardians to agree to a trip or event. They answer yes or no from the email." />}
        render={(r, last) => (
          <Row
            title={r.title}
            subtitle={`${r.label} · closes ${formatBs(r.closesOn, "short")}`}
            meta={`${r.yes} yes · ${r.no} no · ${r.total - r.yes - r.no} no reply`}
            trailing={r.closesOn < today ? <Pill tone="neutral" label="Closed" /> : <Pill status="live" label="Open" />}
            onPress={() => go(`/app/notices/consent/${r.id}`)}
            last={last}
          />
        )}
      />
      {q.data && <NewConsent open={create.open} onClose={create.close} options={q.data.options} />}
    </>
  );
}

function NewConsent({ open, onClose, options }: { open: boolean; onClose: () => void; options: Options }) {
  const f = useForm({ title: "", body: "", closesOn: addDays(todayIso(), 7) });
  const [audience, setAudience] = useState<Audience>({ kind: "school" });
  return (
    <FormSheet open={open} onClose={onClose} title="New consent slip" description="Guardians get an email with yes and no buttons." submitLabel="Send" success="Consent slip sent" action="notices.createConsent" input={() => ({ ...f.values, audience })} onDone={(r) => { f.reset(); go(`/app/notices/consent/${r.id}`); }}>
      {(errors) => (
        <>
          <TextField label="Title" placeholder="Grade 6 trip to Nagarkot" {...f.text("title")} error={errors.title} required />
          <TextField label="Details" placeholder="Date, cost, what to bring" {...f.text("body")} multiline error={errors.body} required />
          <AudiencePicker value={audience} onChange={setAudience} options={options} withStaff={false} error={errors.audience} />
          <DateField label="Replies close on" value={f.values.closesOn} onChange={(v) => f.set("closesOn", v)} error={errors.closesOn} required />
        </>
      )}
    </FormSheet>
  );
}
