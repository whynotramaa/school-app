import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Linking, View } from "react-native";
import { useLocationSharing } from "~/features/driver/location";
import { Scanner } from "~/features/scan/scanner";
import { useParams } from "~/lib/params";
import { useAct, useLoad } from "~/lib/query";
import type { Output } from "~/lib/rpc";
import { Banner, Button, Card, TextField, ask, confirm, Empty, haptic, IconButton, Pill, Page, Section, Segmented, Select, Text, toast } from "~/ui";

type Kind = "pickup" | "drop";

export default function Driver() {
  const [p, set] = useParams("route", "kind");
  const q = useLoad("driver.today", p);
  const active = q.data?.trip?.state === "active" ? q.data.trip.id : null;
  const { status, last, retry } = useLocationSharing(active);
  const problem = status === "denied" || status === "off" || status === "error";
  const warned = useRef("");
  useEffect(() => {
    if (!problem) warned.current = "";
    if (!problem || warned.current === status) return;
    warned.current = status;
    haptic.error();
    ask(status === "off" ? "Location is switched off" : status === "denied" ? "Location access is blocked" : "Can't find your location", status === "off" ? "Guardians can't see the bus until you turn on location services on this phone." : status === "denied" ? "Allow location for Campus so guardians can see the bus." : "Check that you have GPS signal and try again.", [{ label: status === "error" ? "Try again" : "Open settings", onPress: () => (status === "error" ? retry() : void Linking.openSettings()) }]);
  }, [problem, status, retry]);
  const start = useAct("driver.startTrip", { success: "Trip started" });
  const end = useAct("driver.endTrip", { success: "Trip ended" });
  const mark = useAct("driver.markStudent");
  const [scanning, setScanning] = useState(false);
  const [find, setFind] = useState("");
  const blocked = (running: Kind, next: { route?: string; kind?: Kind }) =>
    ask(`${running === "pickup" ? "Pickup" : "Drop"} trip is still running`, "End it first, then you can switch.", [{ label: "End trip and switch", destructive: true, onPress: () => end.run({ tripId: active! }, { onSuccess: () => set(next) }) }]);
  const [busy, setBusy] = useState<string | null>(null);
  const { run, pending } = mark;
  const onMark = useCallback(
    (studentId: string, kind: "boarded" | "dropped") => {
      if (pending || !active) return;
      setBusy(studentId);
      run({ tripId: active, studentId, kind });
    },
    [pending, active, run],
  );
  const scan = (code: string) => {
    const s = q.data?.students.find((x) => x.admissionNo.toLowerCase() === code.toLowerCase());
    if (!active || !s) {
      haptic.error();
      return toast.error(s ? "Start the trip first." : `No student with admission no. ${code} rides this trip.`);
    }
    if (s.boarded && s.dropped) return toast.info(`${s.name} already got off.`);
    const kind = s.boarded ? "dropped" : "boarded";
    setBusy(s.id);
    mark.run({ tripId: active, studentId: s.id, kind }, { onSuccess: () => toast.success(`${s.name} ${kind === "boarded" ? "boarded" : "got off"}`) });
  };
  const sos = useAct("driver.sendSos", { success: (r) => `SOS sent to ${r.notified} people`, onSuccess: () => toast.info("Stay where you are. The office will call you.") });
  return (
    <Page q={q} title="Trips" headerRight={active ? () => <IconButton icon="alert" color="error" label="SOS" onPress={() => confirm("Send SOS?", "The principal, owner and transport manager get an email with your last location.", "Send SOS", () => sos.run({ tripId: active, lat: last.current?.lat, lng: last.current?.lng }))} /> : undefined}>
      {(d) =>
        !d.routes.length ? (
          <Empty module="transport" title="No routes yet" body="Ask the transport manager to create a route. It will appear here." />
        ) : (
          <>
            <Card>
              <Select label="Route" value={d.routeId} options={d.routes} onChange={(v) => (active ? blocked(d.kind, { route: v }) : set({ route: v }))} />
              <Segmented<Kind> label="Trip" value={d.kind} onChange={(v) => (active ? (v !== d.kind && blocked(d.kind, { kind: v })) : set({ kind: v }))} options={[{ value: "pickup", label: "Pickup" }, { value: "drop", label: "Drop" }]} />
            </Card>
            {!d.trip && d.routeId && <Button label="Start trip" icon="route" size="lg" loading={start.pending} onPress={() => start.run({ routeId: d.routeId!, kind: d.kind })} block />}
            {d.trip?.state === "done" && <Banner tone="success" title="Trip finished">This trip already ran today.</Banner>}
            {active && (
              <>
                <Banner tone={problem ? "error" : "info"} title={status === "sharing" ? "Sharing location" : status === "waiting" ? "Finding your location" : status === "off" ? "Location is switched off" : status === "denied" ? "Location access is blocked" : "Can't find your location"} action={problem ? <Button label={status === "error" ? "Try again" : "Open settings"} size="sm" variant="secondary" onPress={() => (status === "error" ? retry() : void Linking.openSettings())} /> : undefined}>
                  {status === "off" ? "Turn on location services on this phone so guardians can see the bus." : status === "denied" ? "Allow location for Campus in settings so guardians can see the bus." : status === "error" ? "Check your GPS signal, then try again." : "Keep Campus open while the trip runs. The screen stays on."}
                </Banner>
                <View style={{ gap: 12 }}>
                  <Button label="Scan ID cards" icon="camera" size="lg" onPress={() => setScanning(true)} block />
                  <Button label="End trip" size="lg" variant="secondary" loading={end.pending} onPress={() => confirm("End this trip?", "Location sharing stops and guardians stop seeing the bus.", "End trip", () => end.run({ tripId: active }))} block />
                </View>
                <Scanner open={scanning} title="Scan to board or drop" hint="Point at the QR on the student's ID card or phone. The first scan marks boarded, the next marks dropped." onScan={scan} onClose={() => setScanning(false)} />
                <Section title="Students" description={`${d.students.filter((s) => (d.kind === "pickup" ? s.boarded : s.dropped)).length} of ${d.students.length} ${d.kind === "pickup" ? "boarded" : "dropped"}`}>
                  {d.students.length === 0 ? (
                    <Empty card module="transport" title="No students on this trip" body="Students appear once they have a stop on this route for this trip." />
                  ) : (
                    <>
                    {d.students.length > 6 && <TextField value={find} onChangeText={setFind} placeholder="Search students" icon="search" autoCorrect={false} accessibilityLabel="Search students" />}
                    {d.students.filter((s) => s.name.toLowerCase().includes(find.trim().toLowerCase())).map((s) => (
                      <Rider key={s.id} student={s} saving={pending && busy === s.id} onMark={onMark} />
                    ))}
                    </>
                  )}
                </Section>
              </>
            )}
          </>
        )
      }
    </Page>
  );
}

type Student = Output<"driver.today">["students"][number];

const Rider = memo(function Rider({ student: { id, name, stop, boarded, dropped }, saving, onMark }: { student: Student; saving: boolean; onMark: (studentId: string, kind: "boarded" | "dropped") => void }) {
  return (
    <Card>
      <View style={{ gap: 4 }}>
        <Text v="title3">{name}</Text>
        <Text v="body3" color="textSecondary">{stop}</Text>
      </View>
      {dropped ? (
        <Pill status="approved" label="Dropped off" style={{ alignSelf: "flex-start" }} />
      ) : boarded ? (
        <>
          <Pill tone="brand" label="On bus" style={{ alignSelf: "flex-start" }} />
          <Button label="Mark dropped" variant="secondary" size="md" loading={saving} disabled={saving} onPress={() => onMark(id, "dropped")} />
        </>
      ) : (
        <Button label="Mark boarded" size="md" loading={saving} disabled={saving} onPress={() => onMark(id, "boarded")} />
      )}
    </Card>
  );
});
