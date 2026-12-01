import { useState } from "react";
import { roleOptions, ROLES } from "@campus/core/roles";
import { StaffFields, staffValues } from "~/features/staff/form";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Avatar, Empty, FormSheet, IconButton, ListPage, Pill, Row, Select, SwitchRow, ToggleChip, useForm, useSheet } from "~/ui";

const ACCESS = { member: ["approved", "Can sign in"], invited: ["pending", "Invited"], none: ["not-started", "No login"] } as const;

export default function Staff() {
  const q = useLoad("staff.list");
  const [showLeft, setShowLeft] = useState(false);
  const add = useSheet();
  return (
    <>
      <ListPage
        q={q}
        title="Staff"
        headerRight={() => <IconButton icon="plus" label="Add staff" onPress={() => add.show()} />}
        rows={(d) => d.rows.filter((r) => (showLeft ? r.status === "left" : r.status !== "left"))}
        keyOf={(r) => r.id}
        search={(r) => `${r.name} ${r.designation ?? ""} ${r.email ?? ""} ${r.phone ?? ""}`}
        searchPlaceholder="Search staff"
        header={() => <ToggleChip label="Former staff" on={showLeft} onPress={() => setShowLeft(!showLeft)} />}
        empty={<Empty module="academics" icon="users" title={showLeft ? "No former staff" : "No staff yet"} body="Add your team. Each person signs in with a code sent to their email." />}
        render={(r, last) => (
          <Row
            title={r.name}
            subtitle={[r.designation, r.role ? ROLES[r.role] : null].filter(Boolean).join(" · ") || "Staff"}
            meta={r.status === "on_leave" ? "On long leave" : r.phone}
            leading={<Avatar name={r.name} gender={r.gender} size={40} />}
            trailing={<Pill status={ACCESS[r.access][0]} label={ACCESS[r.access][1]} />}
            onPress={() => go(`/app/staff/${r.id}`)}
            last={last}
          />
        )}
      />
      {q.data && <AddStaff open={add.open} onClose={add.close} isOwner={q.data.isOwner} />}
    </>
  );
}

function AddStaff({ open, onClose, isOwner }: { open: boolean; onClose: () => void; isOwner: boolean }) {
  const f = useForm(staffValues());
  const [role, setRole] = useState("teacher");
  const [invite, setInvite] = useState(true);
  return (
    <FormSheet open={open} onClose={onClose} title="Add staff" submitLabel="Add staff" success="Staff added" action="staff.addStaff" input={() => ({ ...f.values, role: role as never, sendInvite: invite ? "on" : "" })} onDone={(r) => { f.reset(); go(`/app/staff/${r.id}`); }}>
      {(errors) => (
        <>
          <StaffFields f={f} errors={errors} />
          <Select label="Access" value={role} options={roleOptions(isOwner)} onChange={setRole} />
          <SwitchRow label="Email an invitation" hint="They get a link to sign in with a one-time code." value={invite} onChange={setInvite} />
        </>
      )}
    </FormSheet>
  );
}
