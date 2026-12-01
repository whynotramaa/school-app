import { useState } from "react";
import { View } from "react-native";
import { todayIso } from "@campus/core/bs";
import { TEACHING } from "@campus/core/roles";
import { dates } from "~/features/leave/request";
import { ExportButton } from "~/lib/export";
import { useSchool } from "~/lib/account";
import { go } from "~/lib/navigation";
import { useAct, useLoad } from "~/lib/query";
import { Banner, Button, Card, confirm, DateField, Empty, FormSheet, Group, IconButton, Page, Pill, Progress, Row, Section, Select, Text, TextField, useForm, useSheet } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"leave.staff">>["data"]>;

export default function StaffLeave() {
  const q = useLoad("leave.staff");
  const request = useSheet();
  const decide = useAct("leave.decideStaffLeave", { success: "Decision saved" });
  const cancel = useAct("leave.cancelLeave", { success: "Request withdrawn" });
  const { role } = useSchool();
  const [busy, setBusy] = useState<string | null>(null);
  return (
    <Page q={q} title="Leave" headerRight={q.data?.linked && q.data.balances.length ? () => <IconButton icon="plus" label="Request leave" onPress={() => request.show()} /> : undefined}>
      {(d) => (
        <>
          {!d.linked && <Banner tone="info">Your account isn't linked to a staff profile yet, so you can't request leave. Ask the office to add you.</Banner>}
          {d.isLeader && (
            <Section title="Waiting for approval" description="Approved leave marks the teacher as away on the substitutions page." action={<ExportButton asLink action="leave.exportStaffLeaves" input={undefined} filename="staff-leave" />}>
              {d.queue.length === 0 ? (
                <Empty card module="attendance" title="Nothing is waiting" body="New leave requests from staff show up here." />
              ) : (
                d.queue.map((r) => (
                  <Card key={r.id}>
                    <View style={{ gap: 4 }}>
                      <Text v="title3">{r.name}</Text>
                      <Text v="body3" color="textSecondary">{[r.designation, r.type, `${dates(r)} · ${r.days} day${r.days === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}</Text>
                      <Text v="body2">{r.reason}</Text>
                    </View>
                    {r.own ? (
                      <Text v="body3" color="textTertiary">Someone else has to decide your leave</Text>
                    ) : (
                      <View style={{ flexDirection: "row", gap: 12 }}>
                        <Button label="Decline" variant="secondary" loading={decide.pending && busy === r.id} disabled={decide.pending && busy === r.id} onPress={() => { if (decide.pending) return; setBusy(r.id); decide.run({ id: r.id, status: "rejected" }); }} grow />
                        <Button label="Approve" loading={decide.pending && busy === r.id} disabled={decide.pending && busy === r.id} onPress={() => { if (decide.pending) return; setBusy(r.id); decide.run({ id: r.id, status: "approved" }); }} grow />
                      </View>
                    )}
                  </Card>
                ))
              )}
            </Section>
          )}
          {(d.isLeader || d.linked) && ([...TEACHING, "office"] as string[]).includes(role) && (
            <Section title="Students">
              <Group>
                <Row title="Student leave" subtitle="Requests from guardians" icon="clock" onPress={() => go("/app/leave/students")} last />
              </Group>
            </Section>
          )}
          {d.linked && (
            <>
              <Section title="Your balance" description="Approved days this academic year.">
                {d.balances.length === 0 ? (
                  <Empty card module="attendance" title="No leave types yet" body="The principal sets leave types in setup." />
                ) : (
                  <Card>
                    {d.balances.map((b) => (
                      <View key={b.id} style={{ gap: 8 }}>
                        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                          <Text v="label1">{b.name}</Text>
                          <Text v="label2" color="textSecondary" num>{b.used} of {b.annualDays} used</Text>
                        </View>
                        <Progress value={Math.min(b.used, b.annualDays)} max={b.annualDays} label={`${b.name} used`} />
                      </View>
                    ))}
                  </Card>
                )}
              </Section>
              <Section title="Your requests">
                <Group>
                  {d.mine.length === 0 ? (
                    <Row title="No requests yet" icon="info" last />
                  ) : (
                    d.mine.map((r, i) => (
                      <Row
                        key={r.id}
                        title={r.type}
                        subtitle={`${dates(r)} · ${r.days} day${r.days === 1 ? "" : "s"}`}
                        meta={r.reason}
                        trailing={<Pill status={r.status} />}
                        actions={r.status === "waiting" ? [{ label: "Withdraw request", destructive: true, onPress: () => confirm("Withdraw this request?", undefined, "Withdraw", () => cancel.run({ id: r.id })) }] : undefined}
                        chevron={false}
                        last={i === d.mine.length - 1}
                      />
                    ))
                  )}
                </Group>
              </Section>
              <RequestSheet open={request.open} onClose={request.close} balances={d.balances} />
            </>
          )}
        </>
      )}
    </Page>
  );
}

function RequestSheet({ open, onClose, balances }: { open: boolean; onClose: () => void; balances: Data["balances"] }) {
  const f = useForm({ typeId: balances[0]?.id ?? "", startsOn: todayIso(), endsOn: todayIso(), reason: "" });
  return (
    <FormSheet open={open} onClose={onClose} title="Request leave" description="The principal gets an email to approve it." submitLabel="Send request" success="Leave requested" action="leave.requestLeave" input={() => f.values} onDone={() => f.reset()}>
      {(errors) => (
        <>
          <Select label="Leave type" value={f.values.typeId} options={balances.map((b) => ({ value: b.id, label: b.name, hint: `${Math.max(0, b.annualDays - b.used)} days left` }))} onChange={(v) => f.set("typeId", v)} error={errors.typeId} />
          <DateField label="From" value={f.values.startsOn} onChange={(v) => f.setValues((x) => ({ ...x, startsOn: v, endsOn: x.endsOn < v ? v : x.endsOn }))} error={errors.startsOn} required />
          <DateField label="To" value={f.values.endsOn} onChange={(v) => f.set("endsOn", v)} error={errors.endsOn} required />
          <TextField label="Reason" placeholder="Family function in Pokhara" {...f.text("reason")} multiline error={errors.reason} required />
        </>
      )}
    </FormSheet>
  );
}
