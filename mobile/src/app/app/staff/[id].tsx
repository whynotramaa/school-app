import { useState } from "react";
import { Linking, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { formatBs } from "@campus/core/bs";
import { roleOptions, ROLES, type Role } from "@campus/core/roles";
import { StaffFields, staffValues } from "~/features/staff/form";
import { useAct, useLoad } from "~/lib/query";
import { Avatar, Banner, Button, Card, confirm, Empty, Fact, Facts, FormSheet, Group, IconButton, Page, Pill, Row, Section, SeeAll, Select, SwitchRow, Text, useForm, useSheet } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"staff.member">>["data"]>;

export default function StaffMember() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("staff.member", { id });
  const edit = useSheet();
  const assign = useSheet();
  const unassign = useAct("staff.unassignTeaching", { success: "Class removed" });
  return (
    <Page q={q} title="Staff">
      {(d) => {
        const p = d.person;
        return (
          <>
            <Card>
              <View style={{ alignItems: "center", gap: 8 }}>
                <Avatar name={p.name} gender={p.gender} size={88} />
                <Text v="title1" center>{p.name}</Text>
                <Text v="body3" color="textSecondary">{p.designation ?? "Staff"}{p.role ? ` · ${ROLES[p.role]}` : ""}</Text>
                {p.status !== "active" && <Pill status={p.status === "left" ? "rejected" : "pending"} label={p.status === "left" ? "Former staff" : "On leave"} />}
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button label="Edit details" variant="secondary" icon="edit" onPress={() => edit.show()} grow />
                {p.phone && <IconButton icon="phone" label={`Call ${p.name}`} tone="filled" onPress={() => Linking.openURL(`tel:${p.phone}`)} />}
                {p.email && <IconButton icon="mail" label={`Email ${p.name}`} tone="filled" onPress={() => Linking.openURL(`mailto:${p.email}`)} />}
              </View>
            </Card>
            <Card>
              <Facts>
                <Fact label="Email" value={p.email ?? "Not set"} />
                <Fact label="Mobile" value={p.phone ?? "Not set"} />
                <Fact label="Joined" value={p.joinedOn ? formatBs(p.joinedOn) : "Not set"} />
                {d.classTeacherOf.length > 0 && <Fact label="Class teacher of" value={d.classTeacherOf.join(", ")} />}
              </Facts>
            </Card>
            {d.canManage && !d.isSelf && <Access d={d} />}
            <Section title="Teaching this year" action={d.canManage ? <SeeAll label="Assign" icon="plus" onPress={() => assign.show()} /> : undefined}>
              {d.assignments.length === 0 ? (
                <Empty card module="homework" title="No classes yet" body="Assign the sections and subjects this person teaches. Attendance, homework and marks follow from it." />
              ) : (
                <Group>
                  {d.assignments.map((a, i) => (
                    <Row key={a.id} title={a.subject} subtitle={a.section} icon="book" actions={d.canManage ? [{ label: "Remove", destructive: true, onPress: () => confirm(`Remove ${a.subject} in ${a.section}?`, undefined, "Remove", () => unassign.run({ id: a.id })) }] : undefined} chevron={false} last={i === d.assignments.length - 1} />
                  ))}
                </Group>
              )}
            </Section>
            <EditStaff open={edit.open} onClose={edit.close} d={d} />
            <AssignClass open={assign.open} onClose={assign.close} d={d} />
          </>
        );
      }}
    </Page>
  );
}

function Access({ d }: { d: Data }) {
  const p = d.person;
  const [role, setRole] = useState<string>(p.role ?? "teacher");
  const [teaches, setTeaches] = useState(!!p.alsoTeaches);
  const leader = role === "owner" || role === "principal";
  const change = useAct("staff.changeRole", { success: "Role updated" });
  const invite = useAct("staff.sendStaffInvite", { success: `Invitation sent to ${p.email}` });
  const status = useAct("staff.setStaffStatus", { success: "Status updated" });
  return (
    <Section title="Access">
      <Card>
        {p.access === "member" ? (
          <>
            {leader && <SwitchRow label="Also teaches classes" hint="Lets them take attendance and use the classroom for their own classes." value={teaches} onChange={setTeaches} />}
            <Select label="Role" value={role} options={roleOptions(d.isOwner)} onChange={setRole} />
            <Button label="Change role" variant="secondary" disabled={role === p.role && (!leader || teaches === !!p.alsoTeaches)} loading={change.pending} onPress={() => change.run({ id: p.id, role: role as Role, alsoTeaches: leader && teaches })} block />
          </>
        ) : p.access === "invited" ? (
          <Banner tone="info" title="Invitation sent" action={<Button label="Send again" size="sm" variant="secondary" loading={invite.pending} onPress={() => invite.run({ id: p.id, role: p.role ?? "teacher" })} />}>
            {`Waiting for ${p.email} to accept as ${p.role ? ROLES[p.role] : "staff"}.`}
          </Banner>
        ) : (
          <>
            <Select label="Invite as" value={role} options={roleOptions(d.isOwner)} onChange={setRole} hint={p.email ? undefined : `Add an email address to invite ${p.name}.`} />
            <Button label="Send invitation" disabled={!p.email} loading={invite.pending} onPress={() => invite.run({ id: p.id, role: role as Role })} block />
          </>
        )}
        {p.status === "active" && <Button label="Mark on long leave" size="sm" variant="ghost" onPress={() => status.run({ id: p.id, status: "on_leave" })} />}
        {p.status !== "active" && <Button label="Mark active" size="sm" variant="ghost" onPress={() => status.run({ id: p.id, status: "active" })} />}
        {p.status !== "left" && <Button label="Mark as left and remove access" size="sm" variant="ghost" onPress={() => confirm(`Mark ${p.name} as left?`, "They lose access to Campus right away.", "Mark as left", () => status.run({ id: p.id, status: "left" }))} />}
      </Card>
    </Section>
  );
}

function EditStaff({ open, onClose, d }: { open: boolean; onClose: () => void; d: Data }) {
  const f = useForm(staffValues(d.person));
  return (
    <FormSheet open={open} onClose={onClose} title="Edit staff member" submitLabel="Save" success="Saved" action="staff.updateStaff" input={() => ({ id: d.person.id, ...f.values })}>
      {(errors) => <StaffFields f={f} errors={errors} />}
    </FormSheet>
  );
}

function AssignClass({ open, onClose, d }: { open: boolean; onClose: () => void; d: Data }) {
  const f = useForm({ sectionId: d.sectionOptions[0]?.value ?? "", subjectId: d.subjectOptions[0]?.value ?? "" });
  return (
    <FormSheet open={open} onClose={onClose} title="Assign a class" submitLabel="Assign" success="Class assigned" action="staff.assignTeaching" input={() => ({ staffId: d.person.id, ...f.values })}>
      {(errors) => (
        <>
          <Select label="Section" value={f.values.sectionId} options={d.sectionOptions} onChange={(v) => f.set("sectionId", v)} error={errors.sectionId} searchable />
          <Select label="Subject" value={f.values.subjectId} options={d.subjectOptions} onChange={(v) => f.set("subjectId", v)} error={errors.subjectId} hint="If someone else teaches this subject in the section, they're replaced." searchable />
        </>
      )}
    </FormSheet>
  );
}
