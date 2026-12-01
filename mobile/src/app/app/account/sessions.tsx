import { useQuery } from "@tanstack/react-query";
import { deviceName } from "@campus/core/device";
import { formatBsDateTime } from "@campus/core/time";
import { authClient } from "~/lib/auth";
import { useAct } from "~/lib/query";
import { Button, confirm, Empty, ListPage, Pill, Row } from "~/ui";

export default function Sessions() {
  const q = useQuery({
    queryKey: ["sessions"],
    queryFn: async () => {
      const [list, current] = await Promise.all([authClient.listSessions(), authClient.getSession()]);
      return (list.data ?? [])
        .map((s) => ({ id: s.id, device: deviceName(s.userAgent), ip: s.ipAddress ?? "Unknown", lastActive: new Date(s.updatedAt).toISOString(), current: s.token === current.data?.session.token }))
        .sort((a, b) => Number(b.current) - Number(a.current) || b.lastActive.localeCompare(a.lastActive));
    },
  });
  const one = useAct("sessions.signOutSession", { success: "Signed out that device" });
  const others = useAct("sessions.signOutOthers", { success: "Signed out everywhere else" });
  return (
    <ListPage
      q={q}
      title="Signed-in devices"
      rows={(d) => d}
      keyOf={(r) => r.id}
      header={(d) => (d.length > 1 ? <Button label="Sign out all other devices" variant="secondary" icon="logout" loading={others.pending} onPress={() => confirm("Sign out other devices?", "Everyone else using your account will need to sign in again.", "Sign out", () => others.run({}))} block /> : null)}
      empty={<Empty title="No sessions" />}
      render={(r, last) => (
        <Row title={r.device} subtitle={`${r.ip} · ${formatBsDateTime(r.lastActive)}`} icon="monitor" trailing={r.current ? <Pill status="live" label="This device" /> : <Button label="Sign out" size="sm" variant="secondary" onPress={() => one.run({ id: r.id })} />} last={last} />
      )}
    />
  );
}
