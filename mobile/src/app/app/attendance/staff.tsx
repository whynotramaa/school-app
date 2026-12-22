import { useEffect, useState } from "react";
import { View } from "react-native";
import { MarkPicker, ROW_HUE, type Mark } from "~/features/attendance/marks";
import { ExportButton } from "~/lib/export";
import { useParams } from "~/lib/params";
import { useAct, useLoad } from "~/lib/query";
import { Avatar, Banner, Button, Card, DateField, Empty, Group, Page, Text, TimeField, useColors, useHues } from "~/ui";

export default function StaffAttendance() {
  const [p, set] = useParams("on");
  const q = useLoad("attendance.staff", p);
  const c = useColors();
  const hues = useHues();
  const [rows, setRows] = useState(q.data?.rows ?? []);
  useEffect(() => { if (q.data) setRows(q.data.rows); }, [q.data]);
  const save = useAct("attendance.saveStaffAttendance", { success: "Staff attendance saved" });
  const patch = (id: string, change: Partial<(typeof rows)[number]>) => setRows((all) => all.map((r) => (r.staffId === id ? { ...r, ...change } : r)));
  return (
    <Page q={q} title="Staff attendance" headerRight={q.data?.saved ? () => <ExportButton action="attendance.exportStaffAttendance" input={{ on: q.data!.on }} filename={`staff-attendance-${q.data!.on}`} /> : undefined}>
      {(d) => (
        <>
          <Card>
            <DateField label="Date" value={d.on} onChange={(v) => set({ on: v })} />
          </Card>
          {rows.length === 0 ? (
            <Empty module="attendance" title="No staff yet" body="Add staff, then record who is in each day." />
          ) : (
            <>
              <Banner tone="info">Approved leave is filled in for you. Everyone else starts as present.</Banner>
              <Group>
                {rows.map((r, i) => {
                  const tint = ROW_HUE[r.status as Mark];
                  return (
                    <View key={r.staffId} style={{ paddingHorizontal: 20, paddingVertical: 16, gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.borderSubtle, backgroundColor: tint ? hues[tint].tint : undefined }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                        <Avatar name={r.name} gender={r.gender} size={36} />
                        <View style={{ flex: 1 }}>
                          <Text v="label1">{r.name}</Text>
                          {r.designation && <Text v="label3" color="textTertiary">{r.designation}</Text>}
                        </View>
                      </View>
                      <MarkPicker name={r.name} value={r.status as Mark} onChange={(m) => patch(r.staffId, { status: m })} />
                      {(r.status === "present" || r.status === "late") && <TimeField label="Checked in" value={r.checkInAt} onChange={(v) => patch(r.staffId, { checkInAt: v })} />}
                    </View>
                  );
                })}
              </Group>
              <Button label="Save attendance" size="lg" loading={save.pending} onPress={() => save.run({ on: d.on, rows: rows.map(({ staffId, status, checkInAt }) => ({ staffId, status: status as Mark, checkInAt })) })} block />
            </>
          )}
        </>
      )}
    </Page>
  );
}
