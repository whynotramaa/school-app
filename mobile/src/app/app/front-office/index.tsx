import { View } from "react-native";
import { ExportButton } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useParams } from "~/lib/params";
import { useAct, useLoad } from "~/lib/query";
import { Button, DateField, Empty, FormSheet, Group, IconButton, ListPage, Row, TextField, useForm, useSheet } from "~/ui";

export default function Visitors() {
  const [p, set] = useParams("date");
  const q = useLoad("frontOffice.visitors", p);
  const add = useSheet();
  const out = useAct("frontOffice.checkOutVisitor", { success: "Checked out" });
  const d = q.data;
  return (
    <>
      <ListPage
        q={q}
        title="Front office"
        headerRight={() => (
          <View style={{ flexDirection: "row" }}>
            {d && <ExportButton action="frontOffice.exportVisitors" input={{ date: d.date }} filename={`visitors-${d.date}`} />}
            <IconButton icon="plus" label="Check in visitor" onPress={() => add.show()} />
          </View>
        )}
        rows={(x) => x.rows}
        keyOf={(r) => r.id}
        search={(r) => `${r.name} ${r.purpose} ${r.meeting ?? ""}`}
        header={(x) => (
          <>
            <Group>
              <Row title="Gate passes" subtitle="Early leave with guardian notice" icon="exit" onPress={() => go("/app/front-office/gate-passes")} />
              <Row title="Infirmary" subtitle="Sick bay visits" icon="infirmary" onPress={() => go("/app/front-office/infirmary")} last />
            </Group>
            <DateField label="Visitors on" value={x.date} onChange={(v) => set({ date: v })} />
          </>
        )}
        empty={<Empty module="events" title="No visitors on this day" body="Check visitors in at the gate." action={<Button label="Check in" icon="plus" onPress={() => add.show()} />} />}
        render={(r, last) => (
          <Row
            title={r.name}
            subtitle={`${r.purpose}${r.meeting ? ` · met ${r.meeting}` : ""}`}
            meta={`In ${r.inAt}${r.outAt ? ` · out ${r.outAt}` : ""}${r.phone ? ` · ${r.phone}` : ""}`}
            trailing={r.outAt ? undefined : <Button label="Check out" size="sm" variant="secondary" onPress={() => out.run({ id: r.id })} />}
            chevron={false}
            last={last}
          />
        )}
      />
      {add.open && <CheckIn onClose={add.close} />}
    </>
  );
}

function CheckIn({ onClose }: { onClose: () => void }) {
  const f = useForm({ name: "", phone: "", purpose: "", meeting: "" });
  return (
    <FormSheet open onClose={onClose} title="Check in visitor" submitLabel="Check in" success="Visitor checked in" action="frontOffice.checkInVisitor" input={() => f.values}>
      {(errors) => (
        <>
          <TextField label="Name" placeholder="Sita Sharma" {...f.text("name")} error={errors.name} required autoCapitalize="words" />
          <TextField label="Phone" placeholder="98XXXXXXXX" keyboardType="phone-pad" {...f.text("phone")} error={errors.phone} />
          <TextField label="Purpose" placeholder="Fee enquiry" {...f.text("purpose")} error={errors.purpose} required />
          <TextField label="Person met" placeholder="Principal" {...f.text("meeting")} error={errors.meeting} />
        </>
      )}
    </FormSheet>
  );
}
